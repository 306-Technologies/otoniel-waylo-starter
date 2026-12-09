import { ImageIcon } from "lucide-react"
type ThumbnailProps = {
  src?: string | null
  alt?: string
}

export const Thumbnail = ({ src, alt }: ThumbnailProps) => {
  return (
    <div className="bg-background flex h-8 w-6 items-center justify-center overflow-hidden rounded-[4px]">
      {src ? (
        <img
          loading="lazy"
          src={src}
          alt={alt! || "test"}
          className="h-full w-full object-cover object-center"
          draggable={false}
          width={6}
          height={8}
        />
      ) : (
        <ImageIcon size={16} className="text-muted-foreground" />
      )}
    </div>
  )
}

