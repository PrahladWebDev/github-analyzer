import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';
import { useCountUp, prefersReducedMotion } from '../motion';
import { downloadBlob } from './ExportImageButton';
import { themeColor } from '../theme';

const SLIDE_MS = 6000;
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];

function plain(s) {
  return String(s || '').replace(/[^\p{L}\p{N}\p{P}\p{Zs}]/gu, '').trim();
}

function BigNumber({ value, suffix = '' }) {
  const shown = useCountUp(value, 1100);
  return (
    <span className="wrapped-number tabular-nums">
      {shown.toLocaleString()}
      {suffix}
    </span>
  );
}

// Builds only the slides the data can honestly support.
function buildSlides(data) {
  const { profile, calendar, heatmap, commitTimes, languages, topRepos, scorecard, stats } = data;
  const first = (profile.name || profile.login).split(' ')[0];
  const slides = [];

  slides.push({
    key: 'intro',
    tone: 'accent',
    render: () => (
      <>
        <img
          src={`/api/card/${encodeURIComponent(profile.login)}/avatar.png`}
          alt=""
          className="w-28 h-28 rounded-[32px] border-4 border-white/30 object-cover"
          onError={(e) => {
            // Fall back to GitHub directly if our copy is unavailable.
            if (e.currentTarget.src !== profile.avatarUrl) e.currentTarget.src = profile.avatarUrl;
          }}
        />
        <p className="wrapped-kicker mt-8">Developer Wrapped</p>
        <h2 className="wrapped-title">{first}’s year on GitHub</h2>
        <p className="wrapped-sub wrapped-hint">Tap the right side to go on.</p>
      </>
    )
  });

  if (calendar) {
    slides.push({
      key: 'total',
      tone: 'panel',
      render: () => (
        <>
          <p className="wrapped-kicker">In the last 12 months you made</p>
          <BigNumber value={calendar.total} />
          <p className="wrapped-title-sm">contributions</p>
          <p className="wrapped-sub">
            on {calendar.activeDays} different days{calendar.includesPrivate ? ', private work included' : ''}.
          </p>
        </>
      )
    });
  } else if (commitTimes?.totalSampledPushes) {
    slides.push({
      key: 'total',
      tone: 'panel',
      render: () => (
        <>
          <p className="wrapped-kicker">In the last ~90 days you pushed</p>
          <BigNumber value={commitTimes.totalSampledPushes} />
          <p className="wrapped-title-sm">times to public repos</p>
        </>
      )
    });
  }

  if (calendar?.busiestMonth) {
    const [y, m] = calendar.busiestMonth.month.split('-').map(Number);
    const maxMonth = Math.max(...calendar.months.map((x) => x.count), 1);
    slides.push({
      key: 'month',
      tone: 'inset',
      render: () => (
        <>
          <p className="wrapped-kicker">Your busiest month was</p>
          <h2 className="wrapped-title">{MONTH_NAMES[m - 1]} {y}</h2>
          <p className="wrapped-sub">{calendar.busiestMonth.count} contributions that month.</p>
          <div className="flex items-end gap-1.5 h-28 mt-8 w-full max-w-[18rem]" aria-hidden="true">
            {calendar.months.slice(-12).map((mo) => (
              <div
                key={mo.month}
                className="flex-1 rounded-t-md wrapped-bar"
                style={{
                  height: `${Math.max(4, (mo.count / maxMonth) * 100)}%`,
                  backgroundColor: mo.month === calendar.busiestMonth.month ? themeColor('color-accent') : themeColor('color-border')
                }}
              />
            ))}
          </div>
        </>
      )
    });
  }

  const streak = calendar?.longestStreak ?? heatmap?.longestStreak ?? 0;
  if (streak > 0) {
    slides.push({
      key: 'streak',
      tone: 'accent',
      render: () => (
        <>
          <p className="wrapped-kicker">Your longest streak</p>
          <BigNumber value={streak} />
          <p className="wrapped-title-sm">day{streak === 1 ? '' : 's'} in a row</p>
          {calendar && calendar.currentStreak > 0 && <p className="wrapped-sub">You are on a {calendar.currentStreak}-day streak right now.</p>}
        </>
      )
    });
  }

  if (commitTimes?.totalSampledPushes) {
    const { nightOwlRatio, earlyBirdRatio, weekendRatio } = commitTimes;
    let persona = 'a daytime coder';
    if (nightOwlRatio >= 35 && nightOwlRatio >= earlyBirdRatio) persona = 'a night owl';
    else if (earlyBirdRatio >= 35) persona = 'an early bird';
    slides.push({
      key: 'rhythm',
      tone: 'panel',
      render: () => (
        <>
          <p className="wrapped-kicker">When you code</p>
          <h2 className="wrapped-title">You are {persona}</h2>
          <div className="grid grid-cols-3 gap-3 mt-8 w-full max-w-xs">
            {[
              ['Late night', nightOwlRatio],
              ['Morning', earlyBirdRatio],
              ['Weekends', weekendRatio]
            ].map(([label, v]) => (
              <div key={label} className="rounded-2xl border border-border py-3">
                <div className="text-2xl font-extrabold tabular-nums">{v}%</div>
                <div className="text-xs text-gray-500">{label}</div>
              </div>
            ))}
          </div>
          {calendar?.bestWeekday != null && <p className="wrapped-sub mt-6">Your best day is {WEEKDAYS[calendar.bestWeekday]}.</p>}
        </>
      )
    });
  }

  if (languages.length) {
    const top = languages.slice(0, 4);
    const tokens = ['chart-1', 'chart-2', 'chart-3', 'chart-4'];
    slides.push({
      key: 'language',
      tone: 'inset',
      render: () => (
        <>
          <p className="wrapped-kicker">Your top language</p>
          <h2 className="wrapped-title">{top[0].language}</h2>
          <p className="wrapped-sub">{top[0].percentage}% of your repos.</p>
          <ul className="w-full max-w-xs mt-8 space-y-2.5 text-left">
            {top.map((l, i) => (
              <li key={l.language}>
                <div className="flex justify-between text-sm">
                  <span>{l.language}</span>
                  <span className="tabular-nums text-gray-500">{l.percentage}%</span>
                </div>
                <div className="h-2 rounded-full bg-panel mt-1 overflow-hidden">
                  <div className="h-full rounded-full wrapped-bar-x" style={{ width: `${l.percentage}%`, backgroundColor: themeColor(tokens[i]) }} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )
    });
  }

  const best = topRepos?.[0];
  if (best && best.stars > 0) {
    slides.push({
      key: 'repo',
      tone: 'panel',
      render: () => (
        <>
          <p className="wrapped-kicker">Your most-starred repo</p>
          <h2 className="wrapped-title break-all">{best.name}</h2>
          {best.description && <p className="wrapped-sub">{best.description}</p>}
          <div className="flex gap-6 mt-8">
            <div>
              <BigNumber value={best.stars} />
              <div className="text-sm text-gray-500">stars</div>
            </div>
          </div>
          <p className="wrapped-sub">{stats.totalStars.toLocaleString()} stars across all your repos.</p>
        </>
      )
    });
  }

  if (scorecard) {
    slides.push({
      key: 'archetype',
      tone: 'accent',
      final: true,
      render: () => (
        <>
          <p className="wrapped-kicker">Your developer archetype</p>
          <h2 className="wrapped-title">{plain(scorecard.archetype?.name)}</h2>
          <p className="wrapped-sub">{scorecard.archetype?.description}</p>
          <div className="mt-8 flex flex-col items-center">
            <BigNumber value={scorecard.overall} />
            <div className="text-sm opacity-80">profile score out of 100</div>
          </div>
          <p className="wrapped-foot">{window.location.host}/profile/{profile.login}</p>
        </>
      )
    });
  }

  return slides;
}

// ---- "Save as video": each slide is captured as a picture, then turned
// into a video.
//
// Main path (Chrome, Edge, Android, Safari 16.4+): WebCodecs encodes H.264
// frame by frame and mp4-muxer writes a normal MP4 with its length in the
// header. That matters: WhatsApp and video players read the length from the
// header, and the old screen-recording approach (MediaRecorder) left it out,
// so WhatsApp showed "1 second" and players showed no total time.
// Fallback (older browsers): MediaRecorder, with the WebM length patched in.
const VIDEO_W = 720;
const VIDEO_H = 1280;
const FPS = 30;
const HOLD_MS = 2800;
const FADE_MS = 450;
const SETTLE_MS = 1500;
const AVC_CODECS = ['avc1.4d0028', 'avc1.42e028', 'avc1.640028', 'avc1.42001f'];

// Takes a picture of a slide with the browser's own renderer (html-to-image),
// so it looks exactly like the screen. Entrance animations are switched off
// first so every line is captured at full opacity.
async function snapshotSlide(el, pixelRatio) {
  const { toCanvas } = await import('html-to-image');
  el.classList.add('wrapped-still');
  try {
    // A photo that fails to load must never stall the capture: use a blank
    // pixel instead, and give up after 15 seconds.
    const shot = toCanvas(el, {
      pixelRatio,
      skipFonts: true,
      cacheBust: false,
      imagePlaceholder: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
    });
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Taking the picture took too long. Please try again.')), 15000));
    return await Promise.race([shot, timeout]);
  } finally {
    el.classList.remove('wrapped-still');
  }
}

function drawCover(ctx, img, alpha = 1) {
  const r = Math.max(VIDEO_W / img.width, VIDEO_H / img.height);
  const w = img.width * r;
  const h = img.height * r;
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, (VIDEO_W - w) / 2, (VIDEO_H - h) / 2, w, h);
  ctx.globalAlpha = 1;
}

function drawProgress(ctx, count, index, part) {
  const pad = 24;
  const gap = 8;
  const segW = (VIDEO_W - pad * 2 - gap * (count - 1)) / count;
  for (let i = 0; i < count; i += 1) {
    const x = pad + i * (segW + gap);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x, 24, segW, 6);
    const fill = i < index ? 1 : i === index ? part : 0;
    if (fill > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, 24, segW * fill, 6);
    }
  }
}

// One video frame at time `t` (ms): the slide, a fade from the previous one,
// and the progress bar.
function drawFrame(ctx, shots, t) {
  const i = Math.min(shots.length - 1, Math.floor(t / HOLD_MS));
  const local = t - i * HOLD_MS;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, VIDEO_W, VIDEO_H);
  if (i > 0 && local < FADE_MS) {
    drawCover(ctx, shots[i - 1]);
    drawCover(ctx, shots[i], local / FADE_MS);
  } else {
    drawCover(ctx, shots[i]);
  }
  drawProgress(ctx, shots.length, i, Math.min(1, local / HOLD_MS));
}

function makeCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = VIDEO_W;
  canvas.height = VIDEO_H;
  return { canvas, ctx: canvas.getContext('2d') };
}

async function pickAvcConfig() {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
  for (const codec of AVC_CODECS) {
    const config = { codec, width: VIDEO_W, height: VIDEO_H, bitrate: 4_000_000, framerate: FPS, avc: { format: 'avc' } };
    try {
      // eslint-disable-next-line no-await-in-loop
      const { supported } = await VideoEncoder.isConfigSupported(config);
      if (supported) return config;
    } catch {
      /* try the next profile */
    }
  }
  return null;
}

function pickRecorderType() {
  if (typeof MediaRecorder === 'undefined') return null;
  const types = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  return types.find((t) => MediaRecorder.isTypeSupported(t)) || null;
}

// Faster than real time, and the MP4 has a proper length in its header.
async function encodeMp4(shots, config, onProgress) {
  const { Muxer, ArrayBufferTarget } = await import('mp4-muxer');
  const { canvas, ctx } = makeCanvas();
  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width: VIDEO_W, height: VIDEO_H, frameRate: FPS },
    fastStart: 'in-memory'
  });
  let failure = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => {
      failure = e;
    }
  });
  encoder.configure(config);

  const frameUs = 1_000_000 / FPS;
  const totalFrames = Math.round((shots.length * HOLD_MS * FPS) / 1000);
  for (let f = 0; f < totalFrames; f += 1) {
    if (failure) throw failure;
    drawFrame(ctx, shots, (f * 1000) / FPS);
    const frame = new VideoFrame(canvas, { timestamp: Math.round(f * frameUs), duration: Math.round(frameUs) });
    encoder.encode(frame, { keyFrame: f % (FPS * 2) === 0 });
    frame.close();
    // Don't let the encoder queue grow without limit on slow phones.
    while (encoder.encodeQueueSize > 8) {
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 5));
    }
    if (f % 10 === 0) {
      onProgress(f / totalFrames);
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  await encoder.flush();
  encoder.close();
  if (failure) throw failure;
  muxer.finalize();
  onProgress(1);
  return { blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }), ext: 'mp4' };
}

// Older browsers: record the canvas in real time.
function recordWithMediaRecorder(shots, mimeType, onProgress) {
  const { canvas, ctx } = makeCanvas();
  const stream = canvas.captureStream(FPS);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 });
  const chunks = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const total = shots.length * HOLD_MS;

  return new Promise((resolve, reject) => {
    recorder.onerror = (e) => reject(e.error || new Error('Recording failed'));
    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const isMp4 = mimeType.startsWith('video/mp4');
      let blob = new Blob(chunks, { type: mimeType.split(';')[0] });
      if (!isMp4) {
        try {
          const { default: fixWebmDuration } = await import('fix-webm-duration');
          blob = await fixWebmDuration(blob, total, { logger: false });
        } catch {
          /* keep the unpatched file */
        }
      }
      resolve({ blob, ext: isMp4 ? 'mp4' : 'webm' });
    };
    let start = null;
    const frame = (now) => {
      if (start === null) start = now;
      const t = Math.min(total, now - start);
      drawFrame(ctx, shots, t);
      onProgress(t / total);
      if (t < total) requestAnimationFrame(frame);
      else setTimeout(() => recorder.stop(), 250);
    };
    recorder.start(250);
    requestAnimationFrame(frame);
  });
}

async function makeVideo(shots, onProgress) {
  const config = await pickAvcConfig();
  if (config) {
    try {
      return await encodeMp4(shots, config, onProgress);
    } catch {
      /* fall through to the recorder */
    }
  }
  const mimeType = pickRecorderType();
  if (!mimeType) throw new Error('This browser cannot make videos. Try Chrome or Safari.');
  return recordWithMediaRecorder(shots, mimeType, onProgress);
}

export default function WrappedStory({ data, onClose, onOpenCard }) {
  const slides = useMemo(() => buildSlides(data), [data]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [saving, setSaving] = useState(false);
  // null, or { phase: 'capture' | 'record', progress: 0..1 } while making the video
  const [video, setVideo] = useState(null);
  const [videoError, setVideoError] = useState(null);
  const canRecord = useMemo(
    () => (typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined') || Boolean(pickRecorderType()),
    []
  );
  const slideRef = useRef(null);
  const holdRef = useRef(false);
  const videoRef = useRef(null);
  videoRef.current = video;
  const slide = slides[index];
  const last = index === slides.length - 1;

  const next = useCallback(() => {
    setElapsed(0);
    setIndex((i) => Math.min(slides.length - 1, i + 1));
  }, [slides.length]);
  const prev = useCallback(() => {
    setElapsed(0);
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  // Auto-advance, paused while holding, paused manually, or on the last slide.
  useEffect(() => {
    if (paused || last) return undefined;
    let raf;
    let lastTs = performance.now();
    const tick = (ts) => {
      if (!holdRef.current) setElapsed((e) => e + (ts - lastTs));
      lastTs = ts;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, last, index]);

  useEffect(() => {
    if (elapsed >= SLIDE_MS) next();
  }, [elapsed, next]);

  useEffect(() => {
    const onKey = (e) => {
      if (videoRef.current) return;
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [next, prev, onClose]);

  async function saveSlide() {
    if (!slideRef.current) return;
    setSaving(true);
    try {
      const canvas = await snapshotSlide(slideRef.current, Math.max(2, VIDEO_W / slideRef.current.offsetWidth));
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
      if (blob) downloadBlob(blob, `${data.profile.login}-wrapped-${slide.key}.png`);
    } catch {
      /* ignore — the button simply re-enables */
    } finally {
      setSaving(false);
    }
  }

  async function saveVideo() {
    if (video) return;
    const startIndex = index;
    setVideoError(null);
    setPaused(true);
    try {
      const shots = [];
      for (let i = 0; i < slides.length; i += 1) {
        setVideo({ phase: 'capture', progress: i / slides.length });
        setElapsed(0);
        setIndex(i);
        // Let the slide's numbers and bars finish animating before the picture.
        await new Promise((r) => setTimeout(r, SETTLE_MS));
        const el = slideRef.current;
        shots.push(await snapshotSlide(el, Math.max(1, VIDEO_W / el.offsetWidth)));
      }
      setVideo({ phase: 'record', progress: 0 });
      const { blob, ext } = await makeVideo(shots, (p) => setVideo({ phase: 'record', progress: p }));
      downloadBlob(blob, `${data.profile.login}-year-in-review.${ext}`);
    } catch (err) {
      setVideoError(err?.message || 'Could not make the video.');
    } finally {
      setVideo(null);
      setIndex(startIndex);
      setElapsed(0);
    }
  }

  function onTap(e) {
    if (video) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX - rect.left < rect.width / 3) prev();
    else next();
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-0 sm:p-6" role="dialog" aria-modal="true" aria-label="Developer Wrapped">
      <div className="relative w-full h-full sm:h-[min(88vh,780px)] sm:w-auto sm:aspect-[9/16] sm:rounded-[28px] overflow-hidden flex flex-col">
        {/* progress */}
        <div className="absolute top-0 inset-x-0 z-20 flex gap-1 px-3 pt-3">
          {slides.map((s, i) => (
            <div key={s.key} className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden">
              <div
                className="h-full bg-white"
                style={{ width: i < index ? '100%' : i === index ? `${last ? 100 : Math.min(100, (elapsed / SLIDE_MS) * 100)}%` : '0%' }}
              />
            </div>
          ))}
        </div>
        <div className="absolute top-5 inset-x-0 z-20 flex justify-end gap-1 px-3">
          <button onClick={() => setPaused((p) => !p)} disabled={Boolean(video)} className="wrapped-ctrl disabled:opacity-40" aria-label={paused ? 'Play' : 'Pause'}>
            <Icon name={paused ? 'play' : 'pause'} size={18} />
          </button>
          <button onClick={onClose} disabled={Boolean(video)} className="wrapped-ctrl disabled:opacity-40" aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </div>

        <div
          ref={slideRef}
          key={slide.key}
          className={`wrapped-slide wrapped-${slide.tone} flex-1 flex flex-col items-center justify-center text-center px-8 pt-16 pb-24 select-none cursor-pointer ${prefersReducedMotion() ? '' : 'wrapped-enter'}`}
          onClick={onTap}
          onPointerDown={() => {
            holdRef.current = true;
          }}
          onPointerUp={() => {
            holdRef.current = false;
          }}
          onPointerLeave={() => {
            holdRef.current = false;
          }}
        >
          {slide.render()}
        </div>

        {videoError && (
          <p className="absolute bottom-20 inset-x-4 z-20 text-center text-sm text-white bg-black/50 rounded-xl px-3 py-2">{videoError}</p>
        )}
        {video && (
          <p className="absolute bottom-20 inset-x-4 z-20 text-center text-xs text-white/90" aria-live="polite">
            Keep this tab open until the video downloads.
          </p>
        )}
        <div className="absolute bottom-0 inset-x-0 z-20 flex items-center justify-between gap-2 px-4 pb-4">
          <button onClick={prev} disabled={index === 0 || Boolean(video)} className="wrapped-ctrl disabled:opacity-30" aria-label="Previous slide">
            <Icon name="chevronLeft" size={20} />
          </button>
          <div className="flex flex-wrap justify-center gap-2">
            <button onClick={saveSlide} disabled={saving || Boolean(video)} className="wrapped-pill disabled:opacity-50">
              <Icon name="download" size={16} /> {saving ? 'Saving…' : 'Save slide'}
            </button>
            {canRecord && (
              <button onClick={saveVideo} disabled={Boolean(video)} className="wrapped-pill disabled:opacity-60">
                <Icon name="play" size={16} />
                {video
                  ? video.phase === 'capture'
                    ? `Preparing… ${Math.round(video.progress * 100)}%`
                    : `Making video… ${Math.round(video.progress * 100)}%`
                  : 'Save as video'}
              </button>
            )}
            {slide.final && onOpenCard && (
              <button onClick={onOpenCard} className="wrapped-pill">
                <Icon name="card" size={16} /> README card
              </button>
            )}
          </div>
          <button onClick={next} disabled={last || Boolean(video)} className="wrapped-ctrl disabled:opacity-30" aria-label="Next slide">
            <Icon name="chevronRight" size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
