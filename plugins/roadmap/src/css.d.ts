// Component styles are CSS modules, imported as a map of class names.
declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}
