// Global error handling utilities

export const setupGlobalErrorHandling = () => {
  // Handle uncaught JavaScript errors
  window.onerror = (message, source, lineno, colno, error) => {
    console.error('Global error caught:', {
      message,
      source,
      lineno,
      colno,
      error
    });
    
    // Prevent the default browser error handling (no user-facing error)
    return true;
  };

  // Handle unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    
    // Prevent the default browser handling (no user-facing error)
    event.preventDefault();
  });

  // Handle errors in event handlers
  window.addEventListener('error', (event) => {
    console.error('Window error event:', event.error);
    
    // Prevent bubbling
    event.preventDefault();
  });
};

// Safe async wrapper that catches all errors
export const safeAsync = async <T>(
  asyncFn: () => Promise<T>,
  fallbackValue?: T,
  errorMessage?: string
): Promise<T | undefined> => {
  try {
    return await asyncFn();
  } catch (error) {
    console.error(errorMessage || 'Async operation failed:', error);
    return fallbackValue;
  }
};

// Safe function wrapper that catches all errors
export const safe = <T extends any[], R>(
  fn: (...args: T) => R,
  fallbackValue?: R,
  errorMessage?: string
) => {
  return (...args: T): R | undefined => {
    try {
      return fn(...args);
    } catch (error) {
      console.error(errorMessage || 'Function execution failed:', error);
      return fallbackValue;
    }
  };
};

// Suppress React DevTools errors in production
export const suppressReactErrors = () => {
  if (process.env.NODE_ENV === 'production') {
    const originalError = console.error;
    console.error = (...args: any[]) => {
      if (
        typeof args[0] === 'string' &&
        (args[0].includes('Warning:') || 
         args[0].includes('React DevTools') ||
         args[0].includes('Download the React DevTools'))
      ) {
        return;
      }
      originalError.apply(console, args);
    };
  }
};
