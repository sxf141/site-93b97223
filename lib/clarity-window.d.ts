interface Window {
  clarity?: ((...args: string[]) => void) & { q?: IArguments[] };
}
