import { useState } from 'react'
import type { ReactNode } from 'react'
import type { FileItem, useFileUpload } from '@softr/sdk'
import { CircleAlert, FileIcon, Plus, Upload, X } from 'lucide-react'
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from '#/components/ui/attachment.tsx'
import { Spinner } from '#/components/ui/spinner.tsx'
import { cn } from '#/lib/utils.ts'

/**
 * Files for an ATTACHMENT field, uploaded as soon as they are picked or dropped. The form holds the
 * upload state (`useFileUpload`) so it can block Save while any file is still on its way.
 *
 * Empty, it is a drop zone. With files, each is a tile in a grid of two, with its own progress or
 * error, and a field that takes several ends the grid with an Add more tile.
 */
export function AttachmentInput({
  id,
  multiple,
  upload,
  disabled,
  className,
  'aria-invalid': invalid,
}: {
  id: string
  multiple: boolean
  upload: ReturnType<typeof useFileUpload>
  disabled?: boolean
  className?: string
  'aria-invalid'?: boolean
}) {
  const [dragging, setDragging] = useState(false)
  const full = !multiple && upload.files.length > 0

  /** Uploads what was picked or dropped; a single-file field takes the first file only. */
  function add(files: FileList | null) {
    const picked = Array.from(files ?? [])
    for (const file of multiple ? picked : picked.slice(0, 1)) upload.upload(file)
  }

  // Always mounted, so the field's label keeps pointing at it. A full single-file field takes no more.
  const input = (
    <input
      id={id}
      type="file"
      className="sr-only"
      multiple={multiple}
      disabled={disabled === true || full}
      aria-invalid={invalid}
      onChange={event => {
        add(event.target.files)
        event.target.value = ''
      }}
    />
  )
  const drop = { id, disabled, invalid, dragging, setDragging, add, input }

  return (
    <div data-kit="attachment-input" className={cn('grid gap-2', multiple && upload.files.length > 0 && 'sm:grid-cols-2', className)}>
      {upload.files.map(file => (
        <FileTile key={file.id} file={file} disabled={disabled} onRemove={() => (file.status === 'uploading' ? file.cancel() : upload.remove(file.id))} />
      ))}
      {full ? (
        input
      ) : upload.files.length === 0 ? (
        <DropTile {...drop} icon={<Upload />}>
          {dragging ? 'Drop to upload' : `Click to upload or drag ${multiple ? 'files' : 'a file'} here`}
        </DropTile>
      ) : (
        <DropTile {...drop} icon={<Plus />}>
          {dragging ? 'Drop to upload' : 'Add more'}
        </DropTile>
      )}
    </div>
  )
}

/** A tile that opens the file picker on click and takes dropped files. The input sits inside, so its focus shows on the tile. */
function DropTile({
  id,
  disabled,
  invalid,
  dragging,
  setDragging,
  add,
  input,
  icon,
  children,
}: {
  id: string
  disabled?: boolean
  invalid?: boolean
  dragging: boolean
  setDragging: (next: boolean) => void
  add: (files: FileList | null) => void
  input: ReactNode
  icon: ReactNode
  children: ReactNode
}) {
  return (
    <Attachment
      state={invalid === true ? 'error' : 'idle'}
      data-dragging={dragging || undefined}
      data-disabled={disabled === true ? '' : undefined}
      // Its hover, drag and disabled looks are the stylesheet's, on the attachment-input rules.
      className="w-full"
      onDragOver={event => {
        if (!event.dataTransfer.types.includes('Files')) return
        // Taken even when disabled, or the browser opens the dropped file in place of the page.
        event.preventDefault()
        if (!disabled) setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={event => {
        if (!event.dataTransfer.types.includes('Files')) return
        event.preventDefault()
        setDragging(false)
        if (!disabled) add(event.dataTransfer.files)
      }}
    >
      <AttachmentMedia>{icon}</AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle>{children}</AttachmentTitle>
      </AttachmentContent>
      {/* A label over the whole tile, so a click anywhere opens the file picker. */}
      <AttachmentTrigger render={<label htmlFor={id} />} className={disabled ? 'cursor-not-allowed' : 'cursor-pointer'} />
      {input}
    </Attachment>
  )
}

const IMAGE = /\.(png|jpe?g|gif|webp|avif|svg)$/i

function FileTile({ file, disabled, onRemove }: { file: FileItem; disabled?: boolean; onRemove: () => void }) {
  const image = file.status === 'done' && (file.type?.startsWith('image/') === true || IMAGE.test(file.filename))
  return (
    <Attachment state={file.status === 'uploading' ? 'uploading' : file.status === 'error' ? 'error' : 'done'} className="w-full">
      <AttachmentMedia variant={image ? 'image' : 'icon'}>
        {image ? <img src={file.url} alt="" /> : file.status === 'uploading' ? <Spinner /> : file.status === 'error' ? <CircleAlert /> : <FileIcon />}
      </AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle>{file.filename}</AttachmentTitle>
        <AttachmentDescription>
          {file.status === 'uploading'
            ? `${file.progress}%`
            : file.status === 'error'
              ? file.error.message
              : (/\.([^.]+)$/.exec(file.filename)?.[1]?.toUpperCase() ?? 'File')}
        </AttachmentDescription>
      </AttachmentContent>
      <AttachmentActions>
        <AttachmentAction aria-label={`${file.status === 'uploading' ? 'Cancel' : 'Remove'} ${file.filename}`} disabled={disabled} onClick={onRemove}>
          <X />
        </AttachmentAction>
      </AttachmentActions>
    </Attachment>
  )
}
