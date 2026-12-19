/// <reference types="vite/client" />

// vite-imagetools turns asset imports with query directives
// (e.g. "@/assets/x.jpg?format=avif&as=srcset") into plain URL/srcset strings.
declare module "@/assets/*" {
  const src: string;
  export default src;
}
