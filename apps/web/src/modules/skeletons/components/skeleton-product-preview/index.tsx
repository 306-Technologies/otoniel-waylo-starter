import { Card } from "@waylo-commerce/ui/components/card"
const SkeletonProductPreview = () => {
  return (
    <div className="animate-pulse">
      <Card className="aspect-[3/5] w-full bg-gray-100 bg-background" />
    </div>
  )
}

export default SkeletonProductPreview

