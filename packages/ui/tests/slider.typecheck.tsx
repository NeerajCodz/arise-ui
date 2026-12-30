import { Slider } from '@arise-ui/ui';
import { Slider as GallerySlider } from '../../../src/ui/handlers/slider';

// Packed Slider intentionally exports the Default component. Version dispatch
// belongs to the existing private gallery handler; neither API is expanded.
export const publicRange = <Slider value={[20, 80]} orientation="vertical" onValueChange={(values) => {
  values satisfies number[];
}} />;

export const galleryRange = <GallerySlider version="angular-corner" defaultValue={[20, 80]} orientation="vertical" />;
