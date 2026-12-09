import { CategoryGridBlock } from "./category-grid"
import { CtaBandBlock } from "./cta-band"
import { FaqBlock } from "./faq"
import { FeatureGridBlock } from "./feature-grid"
import { HeroBlock } from "./hero"
import { HeroSliderBlock } from "./hero-slider"
import { MediaTextBlock } from "./media-text"
import { ProductRailBlock } from "./product-rail"
import { QuickOrderBlock } from "./quick-order"
import { RichTextBlock } from "./rich-text"
import { SignUpBlock } from "./sign-up"

// The page blocks, in the order the admin offers them. Slugs match the contract's blockType.
export const PAGE_BLOCKS = [
  HeroBlock,
  HeroSliderBlock,
  QuickOrderBlock,
  ProductRailBlock,
  CategoryGridBlock,
  RichTextBlock,
  MediaTextBlock,
  CtaBandBlock,
  FeatureGridBlock,
  FaqBlock,
  SignUpBlock,
]
