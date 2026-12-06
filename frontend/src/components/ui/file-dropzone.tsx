import {
  AlertCircleIcon,
  FileIcon,
  FileTextIcon,
  UploadIcon,
  XIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useFileUpload } from "@/components/ui/file-dropzone-utils/use-file-upload";

/**
 * Integrated from 21st.dev MCP component: File Dropzone [id: 19201] by joyco
 * Customized for FactoryGPT Milestone 1 PDF document selection and validation.
 */
export interface FileDropzoneProps {
  accept?: string;
  maxSizeMB?: number;
  maxFiles?: number;
  multiple?: boolean;
  onUpload?: (file: File) => Promise<unknown> | void;
  onFileSelected?: (file: File | null) => void;
  selectedFile?: File | null;
}

export const FileDropzone = ({
  accept = "application/pdf,.pdf",
  maxSizeMB = 50,
  maxFiles,
  multiple = false,
  onUpload,
  onFileSelected,
  selectedFile,
}: FileDropzoneProps) => {
  const maxSize = maxSizeMB * 1024 * 1024;
  const finalMaxFiles = maxFiles ?? (multiple ? 5 : 1);

  const {
    files,
    isDragging,
    errors,
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDrop,
    openFileDialog,
    removeFile,
    getInputProps,
  } = useFileUpload({
    accept,
    maxSize,
    maxFiles: finalMaxFiles,
    onUpload,
    onFilesChange: (next) => {
      onFileSelected?.(next[0]?.file ?? null);
    },
  });

  const previewUrl = files[0]?.preview || null;
  const uploadedFile =
    selectedFile === undefined ? files[0]?.file || null : selectedFile;
  const hasFiles = files.length > 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        {/* Drop area */}
        <div
          className="relative flex min-h-44 flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-input bg-muted/30 p-5 transition-colors data-[dragging=true]:border-primary data-[dragging=true]:bg-accent/70 has-[input:focus]:border-ring has-[input:focus]:ring-2 has-[input:focus]:ring-ring/30"
          data-dragging={isDragging || undefined}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          <input
            {...getInputProps()}
            aria-label="Upload PDF file"
            className="sr-only"
          />

          {/* Single file mode: show selected PDF file inside drop area */}
          {!multiple && uploadedFile ? (
            <div className="flex flex-col items-center justify-center gap-2 text-center">
              {previewUrl ? (
                <img
                  alt={uploadedFile.name || "Uploaded file"}
                  className="mx-auto max-h-32 rounded object-contain"
                  src={previewUrl}
                />
              ) : (
                <>
                  <div
                    aria-hidden="true"
                    className="flex size-14 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-secondary/50 text-primary"
                  >
                    <FileTextIcon className="size-7" />
                  </div>
                  <p className="text-sm font-bold text-foreground">
                    {uploadedFile.name}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground">
                    PDF &middot;{" "}
                    {uploadedFile.size < 1024 * 1024
                      ? `${(uploadedFile.size / 1024).toFixed(1)} KB`
                      : `${(uploadedFile.size / 1024 / 1024).toFixed(2)} MB`}
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-4 py-2 text-center">
              <div
                aria-hidden="true"
                className="mb-2.5 flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card text-primary shadow-xs"
              >
                <FileTextIcon className="size-5" />
              </div>
              <p className="mb-1 text-sm font-medium text-foreground">
                Drop your industrial PDF {multiple ? "files" : "document"} here
              </p>
              <p className="text-xs text-muted-foreground">
                PDF files only (.pdf) &middot; Maximum {maxSizeMB} MB per file
              </p>
              <Button
                className="mt-4"
                onClick={openFileDialog}
                variant="outline"
                size="sm"
              >
                <UploadIcon
                  aria-hidden="true"
                  className="-ms-0.5 size-4 opacity-75"
                />
                Select PDF file
              </Button>
            </div>
          )}
        </div>

        {/* Remove button for single file mode */}
        {!multiple && uploadedFile && (
          <div className="absolute top-3 right-3">
            <button
              aria-label="Remove selected file"
              className="z-10 flex size-7 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => removeFile(files[0]?.id)}
              type="button"
            >
              <XIcon aria-hidden="true" className="size-4" />
            </button>
          </div>
        )}
      </div>

      {/* Error messages */}
      {errors.length > 0 && (
        <div
          className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          role="alert"
        >
          <AlertCircleIcon className="size-4 shrink-0" />
          <span>{errors[0]}</span>
        </div>
      )}

      {/* Multiple files list */}
      {multiple && hasFiles && (
        <div className="space-y-2">
          {files.map((fileWithPreview) => {
            const { id, file, preview } = fileWithPreview;
            return (
              <div
                key={id}
                className="relative flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-3"
              >
                {preview ? (
                  <img
                    src={preview}
                    alt={file.name}
                    className="size-10 shrink-0 rounded object-cover"
                  />
                ) : (
                  <div className="flex size-10 shrink-0 items-center justify-center rounded border bg-card">
                    <FileIcon className="size-4 opacity-60" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {file.size < 1024 * 1024
                      ? `${(file.size / 1024).toFixed(1)} KB`
                      : `${(file.size / 1024 / 1024).toFixed(2)} MB`}
                  </p>
                </div>
                <button
                  onClick={() => removeFile(id)}
                  aria-label={`Remove ${file.name}`}
                  className="shrink-0 text-muted-foreground transition-colors hover:text-destructive"
                  type="button"
                >
                  <XIcon className="size-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FileDropzone;
