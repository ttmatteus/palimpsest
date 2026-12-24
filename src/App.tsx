import {useCallback, useEffect, useRef, useState} from 'react';
import {FakeElevenTransition} from './components/FakeElevenTransition';
import {PhaseRenderer} from './components/PhaseRenderer';
import type {FakeTransitionPayload, PhaseApiResponse} from './types';
import {unlockTransitionAudio} from './utils/transitionAudio';

type LoadState =
  | {status: 'loading'}
  | {status: 'ready'; data: PhaseApiResponse}
  | {status: 'not-found'}
  | {status: 'error'};

export default function App() {
  const previewFake =
    typeof window !== 'undefined'
      ? (
          window as Window & {
            __PALIMPSEST_PREVIEW_FAKE__?: {
              nextPath: string;
              data: FakeTransitionPayload;
            };
          }
        ).__PALIMPSEST_PREVIEW_FAKE__
      : undefined;
  const [state, setState] = useState<LoadState>({status: 'loading'});
  const [pendingFake, setPendingFake] = useState<{
    nextPath: string;
    data: FakeTransitionPayload;
  } | null>(() => previewFake ?? null);
  const skipInitialLoadRef = useRef(Boolean(previewFake));
  const [revealLetterFromBlur, setRevealLetterFromBlur] = useState(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).has('reveal'),
  );
  const phaseCommentRef = useRef<Comment | null>(null);

  const loadPath = useCallback(
    async (pathname: string, search: string, replaceOnRedirect = true) => {
      const params = new URLSearchParams(search);
      const wantsReplay = params.has('replay');

      const apiParams = new URLSearchParams();
      apiParams.set('path', pathname);
      if (wantsReplay) {
        apiParams.set('replay', '1');
      }

      try {
        const res = await fetch(`/api/phase?${apiParams.toString()}`, {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
        });

        if (res.status === 404) {
          document.title = '404';
          setState({status: 'not-found'});
          return;
        }

        if (!res.ok) {
          setState({status: 'error'});
          return;
        }

        const data = (await res.json()) as PhaseApiResponse;
        document.title = data.title;

        const targetUrl = data.redirectTo || data.canonicalPath;
        if (replaceOnRedirect && targetUrl) {
          const currentPath = window.location.pathname;
          const stripReplay = Boolean(data.redirectTo && wantsReplay);
          if (currentPath !== targetUrl || stripReplay) {
            window.history.replaceState({}, '', targetUrl);
          }
        }

        setState({status: 'ready', data});
      } catch {
        setState({status: 'error'});
      }
    },
    [],
  );

  useEffect(() => {
    if (skipInitialLoadRef.current) return;
    void loadPath(window.location.pathname, window.location.search, true);
  }, [loadPath]);

  useEffect(() => {
    const handlePopState = () => {
      void loadPath(window.location.pathname, window.location.search, true);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [loadPath]);

  useEffect(() => {
    if (state.status !== 'ready') return;

    const existingComment =
      phaseCommentRef.current ||
      Array.from(document.body.childNodes).find(
        (node): node is Comment => node.nodeType === 8,
      ) ||
      null;
    const nextComment =
      state.data.payload?.kind === 'image-form'
        ? state.data.payload.comment
        : undefined;

    if (!nextComment) {
      existingComment?.remove();
      phaseCommentRef.current = null;
      return;
    }

    if (existingComment) {
      existingComment.nodeValue = nextComment;
      phaseCommentRef.current = existingComment;
      return;
    }

    const comment = document.createComment(nextComment);
    document.body.append(comment);
    phaseCommentRef.current = comment;
  }, [state]);

  const reloadToPath = useCallback((nextPath: string, reveal = false) => {
    const target = new URL(nextPath, window.location.origin);
    if (reveal) {
      target.searchParams.set('reveal', '1');
    }
    window.location.assign(`${target.pathname}${target.search}${target.hash}`);
  }, []);

  const handleAdvance = useCallback(
    (nextPath: string, fakeTransition?: FakeTransitionPayload) => {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

      if (fakeTransition && !prefersReducedMotion) {
        unlockTransitionAudio();
        setPendingFake({nextPath, data: fakeTransition});
        return;
      }

      setPendingFake(null);
      setRevealLetterFromBlur(false);
      reloadToPath(nextPath);
    },
    [reloadToPath],
  );

  const handleFakeComplete = useCallback(() => {
    if (!pendingFake) return;
    const {nextPath} = pendingFake;
    setPendingFake(null);
    reloadToPath(nextPath, true);
  }, [pendingFake, reloadToPath]);

  const handleRevealComplete = useCallback(() => {
    setRevealLetterFromBlur(false);
    const url = new URL(window.location.href);
    if (url.searchParams.has('reveal')) {
      url.searchParams.delete('reveal');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);

  if (pendingFake) {
    return (
      <div className="relative min-h-screen w-full bg-[#000000]">
        <FakeElevenTransition
          data={pendingFake.data}
          onComplete={handleFakeComplete}
        />
      </div>
    );
  }

  if (state.status === 'loading') {
    return <div className="relative min-h-screen w-full bg-[#020202]" />;
  }

  if (state.status === 'not-found') {
    return (
      <main className="relative flex min-h-screen w-full items-center justify-center bg-[#020202] text-[#85817c]">
        <span className="text-[13px] tracking-[0.2em]">not found.</span>
      </main>
    );
  }

  if (state.status === 'error' || !state.data.payload) {
    return (
      <main className="relative flex min-h-screen w-full items-center justify-center bg-[#020202] text-[#85817c]">
        <span className="text-[13px] tracking-[0.15em]">unavailable.</span>
      </main>
    );
  }

  return (
    <div className="relative min-h-screen w-full bg-[#020202]">
      <PhaseRenderer
        route={state.data.route}
        payload={state.data.payload}
        onAdvance={handleAdvance}
        revealLetterFromBlur={revealLetterFromBlur}
        onRevealComplete={handleRevealComplete}
      />
    </div>
  );
}
