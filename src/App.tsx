import {useCallback, useEffect, useRef, useState} from 'react';
import {PhaseRenderer} from './components/PhaseRenderer';
import type {PhaseApiResponse} from './types';

type LoadState =
  | {status: 'loading'}
  | {status: 'ready'; data: PhaseApiResponse}
  | {status: 'not-found'}
  | {status: 'error'};

export default function App() {
  const [state, setState] = useState<LoadState>({status: 'loading'});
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

  const handleAdvance = useCallback(
    (nextPath: string) => {
      if (window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
      void loadPath(nextPath, '', true);
    },
    [loadPath],
  );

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
      />
    </div>
  );
}
