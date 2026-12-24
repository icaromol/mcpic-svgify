import {
  type ChangeEvent,
  type ReactElement,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Icon } from "./icon.tsx";
import { cancelTrace, traceImage } from "./inkvec.ts";
import "../../brand/tokens.css";
import "../ui/theme.css";
import "./svg-editor.css";

const NODE_WARNING_THRESHOLD = 500;

const SUPPORTED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/bmp",
  "image/avif",
];

const STRINGS = {
  pt: {
    formats: "PNG, JPG, WEBP, GIF, BMP ou AVIF",
    drop: "Solte aqui o logo (PNG, JPG, WEBP, GIF, BMP ou AVIF)",
    hint: "ou clique para escolher o arquivo",
    choose: "Escolher imagem",
    privacy: "A imagem nunca sai desta aba.",
    original: "Original",
    vector: "SVG",
    download: "Baixar SVG",
    downloadNamed: (n: string) => `Baixar ${n}`,
    reading: "Lendo a imagem…",
    tracing: "Vetorizando…",
    unsupported: (f: string) =>
      `Esse tipo de arquivo não é aceito. Escolha ${f}.`,
    failed: (m: string, f: string) =>
      `Não consegui abrir essa imagem (${m}). Escolha um arquivo ${f} que o seu navegador consiga ler.`,
    heavy: (n: number) =>
      `Esse resultado tem ${n} nós, então pode ser difícil de editar. Tente um logo mais simples ou uma imagem de origem mais limpa.`,
    details: (n: number, origSize: string, size: string, s: string) =>
      `${n} nós · ${origSize} → ${size} · ${s} s`,
    alt: "Original",
    altVector: "SVG vetorizado",
  },
  en: {
    formats: "PNG, JPG, WEBP, GIF, BMP or AVIF",
    drop: "Drop a PNG, JPG, WEBP, GIF, BMP or AVIF image here",
    hint: "or click to choose a file",
    choose: "Choose an image",
    privacy: "Your image never leaves this tab.",
    original: "Original",
    vector: "SVG",
    download: "Download SVG",
    downloadNamed: (n: string) => `Download ${n}`,
    reading: "Reading image…",
    tracing: "Vectorizing…",
    unsupported: (f: string) => `That file type is not supported. Choose ${f}.`,
    failed: (m: string, f: string) =>
      `Could not read this image (${m}). Choose a ${f} file your browser can decode.`,
    heavy: (n: number) =>
      `This result has ${n} nodes, so it may be hard to edit. Try a simpler logo or a cleaner source image.`,
    details: (n: number, origSize: string, size: string, s: string) =>
      `${n} nodes · ${origSize} → ${size} · ${s} s`,
    alt: "Original",
    altVector: "Vectorized SVG",
  },
};

interface Status {
  message: string;
  kind: "idle" | "busy" | "error";
}

interface Vector {
  url: string;
  name: string;
  meta: string;
  nodes: number;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

/**
 * The conversion screen. Self-contained: it needs nothing from the page around it, so it can
 * move into an iframe. It takes over drop and paste on its whole window.
 */
export function SvgEditor({
  lang = "en",
}: {
  lang?: "en" | "pt";
}): ReactElement {
  const t = STRINGS[lang];
  const input = useRef<HTMLInputElement>(null);
  const run = useRef(0);
  const urls = useRef<string[]>([]);
  const [status, setStatus] = useState<Status>();
  const [originalUrl, setOriginalUrl] = useState<string>();
  const [vector, setVector] = useState<Vector>();
  const [announce, setAnnounce] = useState("");
  const [over, setOver] = useState(false);

  function createUrl(blob: Blob): string {
    const url = URL.createObjectURL(blob);
    urls.current.push(url);
    return url;
  }

  function discard(): void {
    run.current++;
    cancelTrace();
    for (const url of urls.current) URL.revokeObjectURL(url);
    urls.current = [];
  }

  async function convert(file: File): Promise<void> {
    discard();
    const current = run.current;
    setOriginalUrl(undefined);
    setVector(undefined);

    if (file.type && !SUPPORTED_TYPES.includes(file.type)) {
      setStatus({ message: t.unsupported(t.formats), kind: "error" });
      return;
    }

    setStatus({ message: t.reading, kind: "busy" });
    setOriginalUrl(createUrl(file));

    try {
      setStatus({ message: t.tracing, kind: "busy" });
      const trace = await traceImage(file);
      if (current !== run.current) return;

      const blob = new Blob([trace.svg], { type: "image/svg+xml" });
      const meta = t.details(
        trace.nodes,
        formatBytes(file.size),
        formatBytes(blob.size),
        (trace.milliseconds / 1000).toFixed(1),
      );
      setVector({
        url: createUrl(blob),
        name: `${file.name.replace(/\.[^.]+$/, "") || "logo"}.svg`,
        meta,
        nodes: trace.nodes,
      });
      setStatus({ message: "", kind: "idle" });
      setAnnounce(`${t.altVector}: ${meta}`);
    } catch (error) {
      if (current !== run.current) return;
      const message = error instanceof Error ? error.message : String(error);
      setStatus({ message: t.failed(message, t.formats), kind: "error" });
    }
  }

  function onFile(file: File | undefined): void {
    if (file) void convert(file);
  }

  // The window listeners are registered once and must reach the latest render.
  const latestOnFile = useRef(onFile);
  latestOnFile.current = onFile;

  // Layout effect: drop and paste work as soon as the editor is on screen.
  // biome-ignore lint/correctness/useExhaustiveDependencies: discard only touches refs
  useLayoutEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    window.addEventListener("dragover", (event) => event.preventDefault(), {
      signal,
    });
    window.addEventListener(
      "drop",
      (event) => {
        event.preventDefault();
        setOver(false);
        latestOnFile.current(event.dataTransfer?.files[0]);
      },
      { signal },
    );
    window.addEventListener(
      "paste",
      (event) => {
        const item = Array.from(event.clipboardData?.items ?? []).find(
          (entry) => entry.type.startsWith("image/"),
        );
        const file = item?.getAsFile();
        if (!file) return;
        event.preventDefault();
        latestOnFile.current(file);
      },
      { signal },
    );
    return () => {
      listeners.abort();
      discard();
    };
  }, []);

  function onChange(event: ChangeEvent<HTMLInputElement>): void {
    onFile(event.target.files?.[0]);
    event.target.value = "";
  }

  function save(): void {
    if (!vector) return;
    const link = document.createElement("a");
    link.href = vector.url;
    link.download = vector.name;
    link.click();
  }

  return (
    <div className="svg-editor">
      <button
        className={over ? "dropzone is-over" : "dropzone"}
        id="dropzone"
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
      >
        <span className="drop-action">
          <span className="drop-action-icon" aria-hidden="true">
            <Icon name="openImage" />
          </span>
          <span>{t.choose}</span>
        </span>
        <span className="dropzone-title">{t.drop}</span>
        <span className="dropzone-hint">{t.hint}</span>
        <span className="privacy">{t.privacy}</span>
      </button>
      <input
        ref={input}
        id="file"
        type="file"
        accept={SUPPORTED_TYPES.join(",")}
        aria-label={t.choose}
        className="visually-hidden"
        tabIndex={-1}
        onChange={onChange}
      />

      <p
        className="status"
        id="status"
        role="status"
        aria-live="polite"
        data-kind={status?.kind}
        hidden={!status?.message}
      >
        <span
          className="status-icon"
          id="status-icon"
          aria-hidden="true"
          hidden={status?.kind !== "busy"}
        >
          <Icon name="load" />
        </span>
        <span className="status-text" id="status-text">
          {status?.message}
        </span>
      </p>
      <p className="visually-hidden" id="announce" aria-live="polite">
        {announce}
      </p>

      <section className="result" id="result" hidden={!vector}>
        <div className="previews">
          <div className="panel">
            <h2>{t.original}</h2>
            <div className="preview">
              <img id="original" src={originalUrl} alt={t.alt} />
            </div>
          </div>
          <div className="panel">
            <h2>{t.vector}</h2>
            <div className="preview">
              <img id="vector" src={vector?.url} alt={t.altVector} />
            </div>
          </div>
        </div>

        <div className="actions">
          <button
            className="download"
            id="download"
            type="button"
            disabled={!vector}
            onClick={save}
          >
            <span className="download-icon" aria-hidden="true">
              <Icon name="download" />
            </span>
            <span id="download-label">
              {vector ? t.downloadNamed(vector.name) : t.download}
            </span>
          </button>
          <p className="details" id="details">
            {vector?.meta}
          </p>
        </div>

        <p
          className="warning"
          id="complexity"
          role="alert"
          hidden={!vector || vector.nodes <= NODE_WARNING_THRESHOLD}
        >
          <span className="warning-icon" aria-hidden="true">
            <Icon name="warning" />
          </span>
          <span id="complexity-text">
            {vector && vector.nodes > NODE_WARNING_THRESHOLD
              ? t.heavy(vector.nodes)
              : null}
          </span>
        </p>
      </section>
    </div>
  );
}
