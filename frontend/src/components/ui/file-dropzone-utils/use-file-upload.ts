import {
  useCallback,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type InputHTMLAttributes,
} from "react";

export interface FileWithPreview {
  id: string;
  file: File;
  preview?: string;
}

export interface UseFileUploadOptions {
  accept?: string;
  maxSize?: number;
  maxFiles?: number;
  onUpload?: (file: File) => Promise<unknown> | void;
  onFilesChange?: (files: FileWithPreview[]) => void;
}

function matchesAccept(file: File, accept?: string): boolean {
  if (!accept || accept === "*") return true;
  const tokens = accept
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  const fileName = file.name.toLowerCase();
  const mimeType = file.type.toLowerCase();

  return tokens.some((token) => {
    if (token.startsWith(".")) {
      return fileName.endsWith(token);
    }
    if (token.endsWith("/*")) {
      const prefix = token.slice(0, -1);
      return mimeType.startsWith(prefix);
    }
    return mimeType === token || (token === "application/pdf" && fileName.endsWith(".pdf"));
  });
}

export function useFileUpload({
  accept,
  maxSize = 50 * 1024 * 1024,
  maxFiles = 1,
  onUpload,
  onFilesChange,
}: UseFileUploadOptions = {}) {
  const [files, setFiles] = useState<FileWithPreview[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const processFiles = useCallback(
    async (incoming: FileList | File[]) => {
      const list = Array.from(incoming);
      if (list.length === 0) return;

      const nextErrors: string[] = [];
      const accepted: FileWithPreview[] = [];

      const slice = maxFiles === 1 ? list.slice(0, 1) : list.slice(0, maxFiles);
      if (list.length > maxFiles) {
        nextErrors.push(`Maximum ${maxFiles} file${maxFiles === 1 ? "" : "s"} allowed.`);
      }

      for (const file of slice) {
        if (!matchesAccept(file, accept)) {
          nextErrors.push(
            `"${file.name}" is not an accepted file type (${accept || "any"}).`,
          );
          continue;
        }
        if (file.size === 0) {
          nextErrors.push(`"${file.name}" is empty (0 bytes).`);
          continue;
        }
        if (file.size > maxSize) {
          const mb = (maxSize / (1024 * 1024)).toFixed(0);
          nextErrors.push(
            `"${file.name}" (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds the ${mb} MB limit.`,
          );
          continue;
        }

        const preview = file.type.startsWith("image/")
          ? URL.createObjectURL(file)
          : undefined;
        accepted.push({
          id: `${file.name}-${file.size}-${Date.now()}`,
          file,
          preview,
        });
      }

      setErrors(nextErrors);
      if (accepted.length > 0) {
        const updated = maxFiles === 1 ? accepted : [...files, ...accepted].slice(0, maxFiles);
        setFiles(updated);
        onFilesChange?.(updated);
        if (onUpload) {
          for (const item of accepted) {
            await onUpload(item.file);
          }
        }
      }
    },
    [accept, files, maxFiles, maxSize, onFilesChange, onUpload],
  );

  const handleDragEnter = useCallback((e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDrop = useCallback(
    (e: DragEvent<HTMLElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      if (e.dataTransfer?.files?.length) {
        void processFiles(e.dataTransfer.files);
      }
    },
    [processFiles],
  );

  const openFileDialog = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const removeFile = useCallback(
    (id?: string) => {
      setErrors([]);
      setFiles((prev) => {
        const next = id ? prev.filter((f) => f.id !== id) : [];
        onFilesChange?.(next);
        return next;
      });
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    },
    [onFilesChange],
  );

  const clearFiles = useCallback(() => {
    removeFile(undefined);
  }, [removeFile]);

  const handleInputChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      if (e.target.files?.length) {
        void processFiles(e.target.files);
      }
    },
    [processFiles],
  );

  const getInputProps = useCallback(
    (): InputHTMLAttributes<HTMLInputElement> & {
      ref: typeof inputRef;
    } => ({
      ref: inputRef,
      type: "file",
      accept,
      multiple: maxFiles > 1,
      onChange: handleInputChange,
    }),
    [accept, handleInputChange, maxFiles],
  );

  return {
    files,
    isDragging,
    errors,
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDrop,
    openFileDialog,
    removeFile,
    clearFiles,
    getInputProps,
  };
}
