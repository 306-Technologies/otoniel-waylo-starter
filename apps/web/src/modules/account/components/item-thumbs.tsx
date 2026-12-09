/** Up to three overlapping item thumbnails, as in the account order and quote tables. */
const ItemThumbs = ({
  items,
}: {
  items: { id: string; thumbnail?: string | null }[]
}) => (
  <span className="flex -space-x-2.5">
    {items.slice(0, 3).map((item) => (
      <span
        key={item.id}
        className="size-8 shrink-0 overflow-hidden rounded-xl border-2 border-card bg-muted"
      >
        {item.thumbnail && (
          <img
            src={item.thumbnail}
            alt=""
            loading="lazy"
            className="size-full object-cover"
          />
        )}
      </span>
    ))}
  </span>
)

export default ItemThumbs
