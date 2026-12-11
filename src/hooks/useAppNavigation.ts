import { useCallback, useEffect, useRef, useState } from 'react';
import { AppRoute, BorrowerStep, LenderStep } from '../types/credit';

export interface NavLocation {
  route: AppRoute;
  borrowerStep: BorrowerStep;
  lenderStep: LenderStep;
  selectedApplicationId: string;
}

interface HistoryPayload {
  finSightLoc: NavLocation;
  finSightIdx: number;
}

function locationToHash(loc: NavLocation): string {
  if (loc.route === 'intro') return '#/';
  if (loc.route === 'home') return '#/home';
  if (loc.route === 'borrower') {
    return `#/borrower/${loc.borrowerStep}`;
  }
  if (loc.lenderStep === 'login') return '#/lender/login';
  if (loc.lenderStep === 'queue') return '#/lender/applications';
  return `#/lender/applicant/${encodeURIComponent(loc.selectedApplicationId)}`;
}

function parseHashToLocation(
  hash: string,
  defaultApplicationId: string
): NavLocation | null {
  const clean = hash.replace(/^#/, '').trim();
  if (!clean || clean === '/' || clean === '/intro') {
    return {
      route: 'intro',
      borrowerStep: 'login',
      lenderStep: 'login',
      selectedApplicationId: defaultApplicationId,
    };
  }
  if (clean === '/home') {
    return {
      route: 'home',
      borrowerStep: 'login',
      lenderStep: 'login',
      selectedApplicationId: defaultApplicationId,
    };
  }
  if (clean.startsWith('/borrower/')) {
    const stepPart = clean.slice('/borrower/'.length) as BorrowerStep;
    const validSteps: BorrowerStep[] = ['login', 'request', 'consent', 'dashboard'];
    const borrowerStep = validSteps.includes(stepPart) ? stepPart : 'login';
    return {
      route: 'borrower',
      borrowerStep,
      lenderStep: 'login',
      selectedApplicationId: defaultApplicationId,
    };
  }
  if (clean === '/lender/login') {
    return {
      route: 'lender',
      borrowerStep: 'login',
      lenderStep: 'login',
      selectedApplicationId: defaultApplicationId,
    };
  }
  if (clean === '/lender/applications' || clean === '/lender/queue') {
    return {
      route: 'lender',
      borrowerStep: 'login',
      lenderStep: 'queue',
      selectedApplicationId: defaultApplicationId,
    };
  }
  if (clean.startsWith('/lender/applicant/')) {
    const appId = decodeURIComponent(clean.slice('/lender/applicant/'.length)) || defaultApplicationId;
    return {
      route: 'lender',
      borrowerStep: 'login',
      lenderStep: 'workspace',
      selectedApplicationId: appId,
    };
  }
  return null;
}

function isSameLocation(a: NavLocation, b: NavLocation): boolean {
  if (a.route !== b.route) return false;
  if (a.route === 'borrower') return a.borrowerStep === b.borrowerStep;
  if (a.route === 'lender') {
    if (a.lenderStep !== b.lenderStep) return false;
    if (a.lenderStep === 'workspace') {
      return a.selectedApplicationId === b.selectedApplicationId;
    }
  }
  return true;
}

export function getFallbackBackLocation(loc: NavLocation): NavLocation | null {
  if (loc.route === 'intro') return null;
  if (loc.route === 'home') {
    return { ...loc, route: 'intro' };
  }
  if (loc.route === 'borrower') {
    if (loc.borrowerStep === 'dashboard') {
      return { ...loc, route: 'borrower', borrowerStep: 'consent' };
    }
    if (loc.borrowerStep === 'consent') {
      return { ...loc, route: 'borrower', borrowerStep: 'request' };
    }
    if (loc.borrowerStep === 'request') {
      return { ...loc, route: 'borrower', borrowerStep: 'login' };
    }
    return { ...loc, route: 'home' };
  }
  if (loc.route === 'lender') {
    if (loc.lenderStep === 'workspace') {
      return { ...loc, route: 'lender', lenderStep: 'queue' };
    }
    if (loc.lenderStep === 'queue') {
      return { ...loc, route: 'lender', lenderStep: 'login' };
    }
    return { ...loc, route: 'home' };
  }
  return { ...loc, route: 'home' };
}

export function getBackLabel(loc: NavLocation, previousLoc: NavLocation | null): string {
  if (loc.route === 'home') return 'Back to Intro';
  if (loc.route === 'borrower') {
    if (loc.borrowerStep === 'login') return 'Back to Home';
    if (loc.borrowerStep === 'request') return 'Back to Sign In';
    if (loc.borrowerStep === 'consent') return 'Back to Loan Request';
    if (loc.borrowerStep === 'dashboard') {
      if (previousLoc?.route === 'home') return 'Back to Home';
      if (previousLoc?.route === 'lender') return 'Back to Lender';
      return 'Back';
    }
  }
  if (loc.route === 'lender') {
    if (loc.lenderStep === 'login') return 'Back to Home';
    if (loc.lenderStep === 'queue') {
      if (previousLoc?.route === 'home') return 'Back to Home';
      if (previousLoc?.route === 'borrower') return 'Back to Borrower';
      return 'Back';
    }
    if (loc.lenderStep === 'workspace') return 'Back to Applications';
  }
  return 'Back';
}

export function useAppNavigation(defaultApplicationId: string) {
  const initialLoc = (() => {
    if (typeof window !== 'undefined') {
      const fromHash = parseHashToLocation(window.location.hash, defaultApplicationId);
      if (fromHash) return fromHash;
    }
    return {
      route: 'intro' as AppRoute,
      borrowerStep: 'login' as BorrowerStep,
      lenderStep: 'login' as LenderStep,
      selectedApplicationId: defaultApplicationId,
    };
  })();

  const [location, setLocation] = useState<NavLocation>(initialLoc);
  const stackRef = useRef<NavLocation[]>([initialLoc]);
  const indexRef = useRef<number>(0);
  const [historyMeta, setHistoryMeta] = useState<{ index: number; stack: NavLocation[] }>({
    index: 0,
    stack: [initialLoc],
  });

  // Seed initial browser history state once
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const payload: HistoryPayload = {
      finSightLoc: initialLoc,
      finSightIdx: 0,
    };
    window.history.replaceState(payload, '', locationToHash(initialLoc));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Listen to browser Back / Forward buttons
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = (event: PopStateEvent) => {
      const state = event.state as HistoryPayload | null;
      if (state && state.finSightLoc) {
        const nextIdx =
          typeof state.finSightIdx === 'number'
            ? Math.max(0, state.finSightIdx)
            : indexRef.current;
        const nextStack = [...stackRef.current];
        nextStack[nextIdx] = state.finSightLoc;
        stackRef.current = nextStack;
        indexRef.current = nextIdx;
        setLocation(state.finSightLoc);
        setHistoryMeta({ index: nextIdx, stack: nextStack });
        return;
      }

      const parsed = parseHashToLocation(window.location.hash, defaultApplicationId);
      if (parsed) {
        setLocation(parsed);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [defaultApplicationId]);

  const navigate = useCallback(
    (patch: Partial<NavLocation>, options?: { replace?: boolean }) => {
      const current = stackRef.current[indexRef.current] ?? location;
      const next: NavLocation = {
        ...current,
        ...patch,
      };

      if (isSameLocation(current, next) && !options?.replace) {
        return;
      }

      if (options?.replace) {
        const nextStack = [...stackRef.current];
        nextStack[indexRef.current] = next;
        stackRef.current = nextStack;
        setLocation(next);
        setHistoryMeta({ index: indexRef.current, stack: nextStack });
        if (typeof window !== 'undefined') {
          const payload: HistoryPayload = {
            finSightLoc: next,
            finSightIdx: indexRef.current,
          };
          window.history.replaceState(payload, '', locationToHash(next));
        }
        return;
      }

      const nextIndex = indexRef.current + 1;
      const truncated = stackRef.current.slice(0, nextIndex);
      const nextStack = [...truncated, next];
      stackRef.current = nextStack;
      indexRef.current = nextIndex;
      setLocation(next);
      setHistoryMeta({ index: nextIndex, stack: nextStack });

      if (typeof window !== 'undefined') {
        const payload: HistoryPayload = {
          finSightLoc: next,
          finSightIdx: nextIndex,
        };
        window.history.pushState(payload, '', locationToHash(next));
      }
    },
    [location]
  );

  const previousLocation =
    historyMeta.index > 0 ? historyMeta.stack[historyMeta.index - 1] ?? null : null;

  const goBack = useCallback(() => {
    const current = stackRef.current[indexRef.current] ?? location;

    // Deterministic step-parent checks where required by flow
    if (current.route === 'home') {
      if (indexRef.current > 0 && stackRef.current[indexRef.current - 1]?.route === 'intro') {
        window.history.back();
      } else {
        navigate({ route: 'intro' });
      }
      return;
    }

    if (current.route === 'lender' && current.lenderStep === 'workspace') {
      if (
        indexRef.current > 0 &&
        stackRef.current[indexRef.current - 1]?.route === 'lender' &&
        stackRef.current[indexRef.current - 1]?.lenderStep === 'queue'
      ) {
        window.history.back();
      } else {
        navigate({ route: 'lender', lenderStep: 'queue' });
      }
      return;
    }

    if (
      current.route === 'borrower' &&
      (current.borrowerStep === 'login' ||
        current.borrowerStep === 'request' ||
        current.borrowerStep === 'consent')
    ) {
      const expectedPrev = getFallbackBackLocation(current);
      const actualPrev =
        indexRef.current > 0 ? stackRef.current[indexRef.current - 1] : null;
      if (expectedPrev && actualPrev && isSameLocation(actualPrev, expectedPrev)) {
        window.history.back();
      } else if (expectedPrev) {
        navigate(expectedPrev);
      }
      return;
    }

    if (current.route === 'lender' && current.lenderStep === 'login') {
      const actualPrev =
        indexRef.current > 0 ? stackRef.current[indexRef.current - 1] : null;
      if (actualPrev?.route === 'home') {
        window.history.back();
      } else {
        navigate({ route: 'home' });
      }
      return;
    }

    // For Borrower Dashboard and Lender Applications: return to actual previous screen in history
    if (indexRef.current > 0) {
      window.history.back();
      return;
    }

    const fallback = getFallbackBackLocation(current);
    if (fallback) {
      navigate(fallback);
    }
  }, [location, navigate]);

  const canGoBack = location.route !== 'intro';
  const backLabel = getBackLabel(location, previousLocation);

  return {
    location,
    previousLocation,
    canGoBack,
    backLabel,
    navigate,
    goBack,
  };
}
