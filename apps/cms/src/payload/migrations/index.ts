import * as migration_20261022_060620_initial from './20261022_060620_initial';
import * as migration_20261111_234152_theme_global from './20261111_234152_theme_global';
import * as migration_20261112_015204_page_blocks_media_roles from './20261112_015204_page_blocks_media_roles';
import * as migration_20261112_182120_theme_logos from './20261112_182120_theme_logos';
import * as migration_20261112_190208_catalog_roles_localisation from './20261112_190208_catalog_roles_localisation';
import * as migration_20261112_192110_snapshot_after_merge from './20261112_192110_snapshot_after_merge';
import * as migration_20261112_193021_catalog_collections from './20261112_193021_catalog_collections';
import * as migration_20261112_204505_block_catalog_pickers from './20261112_204505_block_catalog_pickers';
import * as migration_20261126_063038_hero_slider from './20261126_063038_hero_slider';
import * as migration_20261126_164507_hero_slider_mobile_image from './20261126_164507_hero_slider_mobile_image';
import * as migration_20261126_171725_quick_order_block from './20261126_171725_quick_order_block';
import * as migration_20261126_181815_product_rail_badge from './20261126_181815_product_rail_badge';
import * as migration_20261126_183524_sign_up_block from './20261126_183524_sign_up_block';
import * as migration_20261126_184415_faq_intro_contact from './20261126_184415_faq_intro_contact';
import * as migration_20261208_024803_sign_in_panel from './20261208_024803_sign_in_panel';

export const migrations = [
  {
    up: migration_20261022_060620_initial.up,
    down: migration_20261022_060620_initial.down,
    name: '20261022_060620_initial',
  },
  {
    up: migration_20261111_234152_theme_global.up,
    down: migration_20261111_234152_theme_global.down,
    name: '20261111_234152_theme_global',
  },
  {
    up: migration_20261112_015204_page_blocks_media_roles.up,
    down: migration_20261112_015204_page_blocks_media_roles.down,
    name: '20261112_015204_page_blocks_media_roles',
  },
  {
    up: migration_20261112_182120_theme_logos.up,
    down: migration_20261112_182120_theme_logos.down,
    name: '20261112_182120_theme_logos',
  },
  {
    up: migration_20261112_190208_catalog_roles_localisation.up,
    down: migration_20261112_190208_catalog_roles_localisation.down,
    name: '20261112_190208_catalog_roles_localisation',
  },
  {
    up: migration_20261112_192110_snapshot_after_merge.up,
    down: migration_20261112_192110_snapshot_after_merge.down,
    name: '20261112_192110_snapshot_after_merge',
  },
  {
    up: migration_20261112_193021_catalog_collections.up,
    down: migration_20261112_193021_catalog_collections.down,
    name: '20261112_193021_catalog_collections',
  },
  {
    up: migration_20261112_204505_block_catalog_pickers.up,
    down: migration_20261112_204505_block_catalog_pickers.down,
    name: '20261112_204505_block_catalog_pickers',
  },
  {
    up: migration_20261126_063038_hero_slider.up,
    down: migration_20261126_063038_hero_slider.down,
    name: '20261126_063038_hero_slider',
  },
  {
    up: migration_20261126_164507_hero_slider_mobile_image.up,
    down: migration_20261126_164507_hero_slider_mobile_image.down,
    name: '20261126_164507_hero_slider_mobile_image',
  },
  {
    up: migration_20261126_171725_quick_order_block.up,
    down: migration_20261126_171725_quick_order_block.down,
    name: '20261126_171725_quick_order_block',
  },
  {
    up: migration_20261126_181815_product_rail_badge.up,
    down: migration_20261126_181815_product_rail_badge.down,
    name: '20261126_181815_product_rail_badge',
  },
  {
    up: migration_20261126_183524_sign_up_block.up,
    down: migration_20261126_183524_sign_up_block.down,
    name: '20261126_183524_sign_up_block',
  },
  {
    up: migration_20261126_184415_faq_intro_contact.up,
    down: migration_20261126_184415_faq_intro_contact.down,
    name: '20261126_184415_faq_intro_contact',
  },
  {
    up: migration_20261208_024803_sign_in_panel.up,
    down: migration_20261208_024803_sign_in_panel.down,
    name: '20261208_024803_sign_in_panel'
  },
];
