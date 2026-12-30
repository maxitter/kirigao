export declare function memo<A extends readonly unknown[], R>(fn: (...args: A) => R, cap?: number): (...args: A) => R;
