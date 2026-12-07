const base = new URL('./', import.meta.url);
const completed = new Map();

async function readFile(path, signal, retry) {
  if (completed.has(path)) return completed.get(path);
  for (let attempt = 1; ; attempt++) {
    if (signal.aborted) throw new Error('已关闭');
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal.addEventListener('abort', abort);
    const timer = setTimeout(abort, 25000);
    try {
      const response = await fetch(new URL(path, base), {signal: controller.signal});
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const bytes = new Uint8Array(await response.arrayBuffer());
      completed.set(path, bytes);
      return bytes;
    } catch (error) {
      if (attempt >= 3 || signal.aborted) throw error;
      retry();
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
    }
  }
}

export async function loadRecognizer(report, signal) {
  const {GestureRecognizer, FilesetResolver} = await import('./vision_bundle.mjs');
  const vision = await FilesetResolver.forVisionTasks(new URL('wasm', base).href);
  const modelName = 'gesture_recognizer.task';
  let wasmUrl;
  try {
    let model;
    if (typeof DecompressionStream === 'function') {
      const retry = () => report('流量连接暂时中断，正在重试当前小文件…');
      const manifest = JSON.parse(new TextDecoder().decode(await readFile('parts.json', signal, retry)));
      const wasm = manifest[vision.wasmBinaryPath.split('/').pop()];
      const task = manifest[modelName];
      let done = 0;
      const total = wasm.size + task.size;
      const progress = () => report('加载手势资源：' + (done / 1048576).toFixed(1) + ' / ' + (total / 1048576).toFixed(1) + ' MB');
      progress();
      async function unpack(entry) {
        const pieces = new Array(entry.files.length);
        let next = 0;
        async function worker() {
          while (next < pieces.length) {
            const i = next++;
            pieces[i] = await readFile('parts/' + entry.files[i], signal, retry);
            done += pieces[i].length;
            progress();
          }
        }
        await Promise.all([worker(), worker(), worker()]);
        const stream = new Blob(pieces).stream().pipeThrough(new DecompressionStream('gzip'));
        return new Response(stream).arrayBuffer();
      }
      wasmUrl = URL.createObjectURL(new Blob([await unpack(wasm)], {type:'application/wasm'}));
      vision.wasmBinaryPath = wasmUrl;
      model = new Uint8Array(await unpack(task));
    } else {
      report('正在下载手势模型…');
      model = await readFile(modelName, signal, () => report('正在重试模型下载…'));
    }
    if (signal.aborted) throw new Error('已关闭');
    report('正在初始化手机上的手势引擎…');
    return await GestureRecognizer.createFromOptions(vision, {
      baseOptions:{modelAssetBuffer:model}, runningMode:'VIDEO', numHands:1,
      minHandDetectionConfidence:.5, minHandPresenceConfidence:.5, minTrackingConfidence:.5
    });
  } finally {
    if (wasmUrl) URL.revokeObjectURL(wasmUrl);
  }
}
