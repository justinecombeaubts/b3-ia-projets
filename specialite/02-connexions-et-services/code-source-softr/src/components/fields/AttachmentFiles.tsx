import type { ReactElement, ReactNode } from 'react'
import { FileIcon } from 'lucide-react'
import {
  Attachment,
  AttachmentContent,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from '#/components/ui/attachment.tsx'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '#/components/ui/dialog.tsx'
import { cn } from '#/lib/utils.ts'

type AttachmentFile = { url: string; filename?: string | null }

/** An ATTACHMENT field reads as one file or several, and as null when it holds none. */
type AttachmentValue = AttachmentFile | ReadonlyArray<AttachmentFile> | null | undefined

function filesOf(value: AttachmentValue): ReadonlyArray<AttachmentFile> {
  if (value === null || value === undefined) return []
  return 'url' in value ? [value] : value
}

/** Goes by the name, since a file held for a write carries no type. */
function isImage(file: AttachmentFile): boolean {
  return /\.(avif|gif|jpe?g|png|svg|webp)($|\?)/i.test(file.filename || file.url)
}

/** An attachment's files as tiles: an image alone, opening a preview; any other file as an icon and its name, opening the file. */
export function AttachmentTiles({ value, className }: { value: AttachmentValue; className?: string }) {
  const files = filesOf(value)
  if (files.length === 0) return <p data-kit="attachment-tiles" className={cn('text-sm', className)}>—</p>
  return (
    <AttachmentGroup data-kit="attachment-tiles" className={className}>
      {files.map(file => (isImage(file) ? <ImageTile key={file.url} file={file} /> : <FileTile key={file.url} file={file} />))}
    </AttachmentGroup>
  )
}

/** An image as a tile of its own, with no name, that opens a preview. */
function ImageTile({ file }: { file: AttachmentFile }) {
  return (
    <Attachment orientation="vertical" size="sm">
      <AttachmentMedia variant="image">
        <img src={file.url} alt="" />
      </AttachmentMedia>
      <ImagePreview file={file} trigger={<AttachmentTrigger className="cursor-zoom-in" />} />
    </Attachment>
  )
}

/**
 * Opens the image full size in a dialog over the page, from the trigger it is given. A trigger that is
 * not a button says so with nativeButton, and the dialog gives it a button's role and keys.
 */
function ImagePreview({
  file,
  trigger,
  nativeButton = true,
  children,
}: {
  file: AttachmentFile
  trigger: ReactElement
  nativeButton?: boolean
  children?: ReactNode
}) {
  return (
    <Dialog>
      <DialogTrigger nativeButton={nativeButton} render={trigger} aria-label={`Preview ${file.filename || 'image'}`}>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-4xl">
        <DialogTitle className="sr-only">{file.filename || 'Image'}</DialogTitle>
        <img src={file.url} alt={file.filename ?? ''} className="max-h-[75dvh] w-full rounded-md object-contain" />
      </DialogContent>
    </Dialog>
  )
}

/** A file that is not an image: an icon and its name, opening the file in a new tab. */
function FileTile({ file }: { file: AttachmentFile }) {
  return (
    <Attachment orientation="vertical" size="sm">
      <AttachmentMedia>
        <FileIcon />
      </AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle>{file.filename || 'File'}</AttachmentTitle>
      </AttachmentContent>
      <AttachmentTrigger render={<a href={file.url} target="_blank" rel="noreferrer" />} aria-label={`Open ${file.filename || 'file'}`} />
    </Attachment>
  )
}

/** An attachment's files on one line, for a table cell or a list row: an image as a thumbnail, any other file as an icon and its name. */
export function AttachmentInline({ value, className }: { value: AttachmentValue; className?: string }) {
  const files = filesOf(value)
  if (files.length === 0) return <span data-kit="attachment-inline" className={className}>—</span>
  return (
    <span data-kit="attachment-inline" className={cn('inline-flex flex-wrap items-center gap-1.5 align-middle', className)}>
      {files.map(file =>
        isImage(file) ? (
          // The row opens its record on click. React bubbles clicks from the dialog's portal up here too.
          <span key={file.url} className="inline-flex" onClick={event => event.stopPropagation()}>
            <ImagePreview file={file} nativeButton={false} trigger={<AttachmentMedia variant="image" className="w-8 cursor-zoom-in rounded-md" />}>
              <img src={file.url} alt="" />
            </ImagePreview>
          </span>
        ) : (
          <span key={file.url} className="inline-flex items-center gap-1.5">
            <AttachmentMedia className="w-8 rounded-md">
              <FileIcon />
            </AttachmentMedia>
            {file.filename || 'File'}
          </span>
        ),
      )}
    </span>
  )
}
