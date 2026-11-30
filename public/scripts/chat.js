(() => {
  const form = document.querySelector(".chat-form");
  const question = form && form.querySelector('input[name="question"]');
  const button = document.getElementById("voice-button");
  const status = document.getElementById("voice-status");
  if (!form || !question || !button || !status) return;

  const MAX_RECORDING_MS = 80_000;
  const TARGET_SAMPLE_RATE = 16_000;
  let recorder = null;
  let stream = null;
  let chunks = [];
  let stopTimer = null;
  let starting = false;
  let processing = false;

  function setStatus(message, isError) {
    status.textContent = message;
    status.classList.toggle("is-error", Boolean(isError));
  }

  function stopTracks() {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }
  }

  function writeText(view, offset, text) {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  }

  function encodeWav(audioBuffer) {
    const sourceRate = audioBuffer.sampleRate;
    const sampleCount = Math.floor(audioBuffer.length * TARGET_SAMPLE_RATE / sourceRate);
    if (!sampleCount) throw new Error("Бичлэг хоосон байна.");

    const dataBytes = sampleCount * 2;
    const buffer = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buffer);
    writeText(view, 0, "RIFF");
    view.setUint32(4, 36 + dataBytes, true);
    writeText(view, 8, "WAVE");
    writeText(view, 12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, TARGET_SAMPLE_RATE, true);
    view.setUint32(28, TARGET_SAMPLE_RATE * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeText(view, 36, "data");
    view.setUint32(40, dataBytes, true);

    const channels = [];
    for (let channel = 0; channel < audioBuffer.numberOfChannels; channel += 1) {
      channels.push(audioBuffer.getChannelData(channel));
    }
    const ratio = sourceRate / TARGET_SAMPLE_RATE;
    for (let i = 0; i < sampleCount; i += 1) {
      const position = i * ratio;
      const before = Math.floor(position);
      const after = Math.min(before + 1, audioBuffer.length - 1);
      const fraction = position - before;
      let sample = 0;
      for (const channel of channels) {
        sample += channel[before] + (channel[after] - channel[before]) * fraction;
      }
      sample /= channels.length;
      sample = Math.max(-1, Math.min(1, sample));
      view.setInt16(44 + i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    }
    return new Blob([buffer], { type: "audio/wav" });
  }

  async function toWav(recording) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error("Энэ хөтөч аудио хөрвүүлэлтийг дэмжихгүй байна.");
    const context = new AudioContextClass();
    try {
      const audioBuffer = await context.decodeAudioData(await recording.arrayBuffer());
      return encodeWav(audioBuffer);
    } finally {
      if (context.state !== "closed") await context.close();
    }
  }

  async function transcribe(recording) {
    const wav = await toWav(recording);
    if (wav.size > 3 * 1024 * 1024) {
      throw new Error("Бичлэг 3 МБ-аас хэтэрлээ. Богино бичлэг хийгээрэй.");
    }
    if (wav.size < 50 * 1024) {
      throw new Error("Бичлэг хэт богино байна. Дор хаяж 2 секунд ярьж үзнэ үү.");
    }

    setStatus("Яриаг текст болгож байна…");
    const response = await fetch("/transcribe", {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: wav,
    });
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error("Серверээс ойлгомжгүй хариу ирлээ.");
    }
    if (!response.ok) throw new Error(result.error || "Яриаг текст болгож чадсангүй.");
    question.value = result.text;
    question.dispatchEvent(new Event("input", { bubbles: true }));
    question.focus();
    setStatus("Текст бэлэн. Илгээхийн өмнө шалгаарай.");
  }

  async function finishRecording() {
    clearTimeout(stopTimer);
    stopTracks();
    button.setAttribute("aria-pressed", "false");
    button.textContent = "🎙️ Ярих";
    processing = true;
    button.disabled = true;
    const recording = new Blob(chunks, { type: recorder && recorder.mimeType });
    chunks = [];
    recorder = null;

    try {
      if (!recording.size) throw new Error("Бичлэг хоосон байна. Дахин ярьж үзнэ үү.");
      await transcribe(recording);
    } catch (error) {
      setStatus(error.message || "Бичлэгийг боловсруулахад алдаа гарлаа.", true);
    } finally {
      processing = false;
      button.disabled = false;
    }
  }

  async function startRecording() {
    starting = true;
    button.disabled = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recorder = new MediaRecorder(stream);
      chunks = [];
      recorder.addEventListener("dataavailable", (event) => {
        if (event.data.size) chunks.push(event.data);
      });
      recorder.addEventListener("stop", () => { void finishRecording(); }, { once: true });
      recorder.start(1000);
      button.textContent = "⏹ Дуусгах";
      button.setAttribute("aria-pressed", "true");
      setStatus("Тод ярьж эхлээрэй. Хамгийн ихдээ 80 секунд бичнэ.");
      stopTimer = setTimeout(() => {
        if (recorder && recorder.state === "recording") recorder.stop();
      }, MAX_RECORDING_MS);
    } catch (error) {
      stopTracks();
      recorder = null;
      setStatus(
        error.name === "NotAllowedError"
          ? "Микрофон ашиглах зөвшөөрөл өгнө үү."
          : "Микрофон нээж чадсангүй. HTTPS эсвэл localhost ашиглаж, дахин оролдоно уу.",
        true,
      );
    } finally {
      starting = false;
      button.disabled = processing;
    }
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
    button.disabled = true;
    setStatus("Энэ хөтөч микрофон бичлэгийг дэмжихгүй байна.", true);
    return;
  }
  if (!window.isSecureContext) {
    button.disabled = true;
    setStatus("Микрофон HTTPS эсвэл localhost дээр ажиллана.", true);
    return;
  }

  button.addEventListener("click", () => {
    if (starting || processing) return;
    if (recorder && recorder.state === "recording") {
      recorder.stop();
    } else {
      void startRecording();
    }
  });
})();
