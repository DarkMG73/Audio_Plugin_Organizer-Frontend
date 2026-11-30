import { lazy, Suspense } from "react";

const ImagePicker = lazy(() => import("react-image-picker"));

export default function LazyImagePicker(props) {
   return (
      <Suspense fallback={null}>
         <ImagePicker {...props} />
      </Suspense>
   );
}
