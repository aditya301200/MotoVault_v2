// nativewind-env.d.ts
/// <reference types="nativewind/types" />

declare module '*.css' {
  const content: Record<string, any>;
  export default content;
}