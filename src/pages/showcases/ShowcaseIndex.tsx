/**
 * Showcase Index Page
 * Navigation hub for all component showcases
 */

import { ArrowRight, Package } from 'lucide-react';
import { motion } from 'motion/react';
import { VERSIONS } from '@/ui/types/common';
import { Link } from 'react-router-dom';

interface ShowcaseCategory {
  name: string;
  components: Array<{ name: string; slug: string }>;
}

const categories: ShowcaseCategory[] = [
  {
    name: 'Compositions',
    components: [{ name: 'System UI', slug: 'system' }],
  },
  {
    name: 'Buttons & Actions',
    components: [
      { name: 'Button', slug: 'button' },
      { name: 'Button Group', slug: 'button-group' },
      { name: 'Toggle', slug: 'toggle' },
      { name: 'Toggle Group', slug: 'toggle-group' },
    ],
  },
  {
    name: 'Inputs',
    components: [
      { name: 'Input', slug: 'input' },
      { name: 'Textarea', slug: 'textarea' },
      { name: 'Checkbox', slug: 'checkbox' },
      { name: 'Radio Group', slug: 'radio-group' },
      { name: 'Switch', slug: 'switch' },
      { name: 'Slider', slug: 'slider' },
      { name: 'Select', slug: 'select' },
      { name: 'Label', slug: 'label' },
    ],
  },
  {
    name: 'Data Display',
    components: [
      { name: 'Badge', slug: 'badge' },
      { name: 'Avatar', slug: 'avatar' },
      { name: 'Skeleton', slug: 'skeleton' },
      { name: 'Spinner', slug: 'spinner' },
      { name: 'Table', slug: 'table' },
      { name: 'Data Table', slug: 'data-table' },
      { name: 'Calendar', slug: 'calendar' },
      { name: 'Carousel', slug: 'carousel' },
      { name: 'Aspect Ratio', slug: 'aspect-ratio' },
      { name: 'Analog Clock', slug: 'analog-clock' },
      { name: 'Digital Clock', slug: 'digital-clock' },
      { name: 'Typography', slug: 'typography' },
    ],
  },
  {
    name: 'Navigation',
    components: [
      { name: 'Tabs', slug: 'tabs' },
      { name: 'Pagination', slug: 'pagination' },
      { name: 'Breadcrumb', slug: 'breadcrumb' },
      { name: 'Menubar', slug: 'menubar' },
      { name: 'Navigation Menu', slug: 'navigation-menu' },
      { name: 'Command', slug: 'command' },
    ],
  },
  {
    name: 'Layout',
    components: [
      { name: 'Card', slug: 'card' },
      { name: 'Separator', slug: 'separator' },
      { name: 'Accordion', slug: 'accordion' },
      { name: 'Collapsible', slug: 'collapsible' },
      { name: 'Scroll Area', slug: 'scroll-area' },
    ],
  },
  {
    name: 'Overlays',
    components: [
      { name: 'Dialog', slug: 'dialog' },
      { name: 'Alert Dialog', slug: 'alert-dialog' },
      { name: 'Sheet', slug: 'sheet' },
      { name: 'Drawer', slug: 'drawer' },
      { name: 'Popover', slug: 'popover' },
      { name: 'Tooltip', slug: 'tooltip' },
      { name: 'Hover Card', slug: 'hover-card' },
      { name: 'Dropdown Menu', slug: 'dropdown-menu' },
      { name: 'Context Menu', slug: 'context-menu' },
    ],
  },
  {
    name: 'Feedback',
    components: [
      { name: 'Alert', slug: 'alert' },
      { name: 'Progress', slug: 'progress' },
      { name: 'Sonner (Toast)', slug: 'sonner' },
    ],
  },
];

export function ShowcaseIndex() {
  return (
    <div className="arise-docs-catalog w-full max-w-[1400px] mx-auto sm:px-4 py-12">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mb-12 text-center"
      >
        <div className="flex items-center justify-center gap-3 mb-4">
          <Package aria-hidden="true" className="w-7 h-7 shrink-0 sm:w-10 sm:h-10 text-[color:var(--docs-visible-accent)]" />
          <h1 className="min-w-0 text-3xl sm:text-5xl font-black tracking-tight uppercase [overflow-wrap:anywhere]">
            Component Showcases
          </h1>
        </div>
        <p className="tracking-wider">
          Explore all components across {VERSIONS.length} design versions with interactive controls
        </p>
      </motion.div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {categories.map((category, idx) => (
          <motion.div
            key={category.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: idx * 0.1 }}
            className="arise-docs-index-category relative p-4 sm:p-6"
          >
            <span aria-hidden="true" className="arise-docs-index-backdrop cyber-shape-frame" />
            {/* Category Title */}
            <h2 className="relative text-xl font-black uppercase tracking-wider mb-4">
              {category.name}
            </h2>

            {/* Component Links */}
            <div className="relative space-y-2">
              {category.components.map((component) => (
                <Link
                  key={component.slug}
                  to={`/ui/${component.slug}`}
                  className="arise-docs-index-link cyber-shape-frame group flex items-center justify-between gap-2 p-3"
                >
                  <span className="min-w-0 text-sm font-bold uppercase tracking-wider [overflow-wrap:anywhere]">
                    {component.name}
                  </span>
                  <ArrowRight
                    size={16}
                    aria-hidden="true"
                    className="shrink-0 text-[color:var(--docs-visible-accent)]"
                  />
                </Link>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Footer Note */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.5 }}
        className="mt-12 text-center"
      >
        <p className="text-xs tracking-widest uppercase">
          {categories.reduce((total, category) => total + category.components.length, 0)} component showcases
        </p>
      </motion.div>
    </div>
  );
}

export default ShowcaseIndex;
