"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

// Supabase Auth のログイン状態を購読するフック。
// セッションは @supabase/ssr が Cookie で管理するため、localStorage には保存しない。
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // 自分でログアウトしたのではなくセッションが切れた場合に true
  const [sessionExpired, setSessionExpired] = useState(false);
  const signingOut = useRef(false);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setIsLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        // signOut() を呼んでいないのにログアウトされた ＝ セッション切れ
        setSessionExpired(!signingOut.current);
        signingOut.current = false;
      }
      if (event === "SIGNED_IN") setSessionExpired(false);
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const signOut = useCallback(async () => {
    signingOut.current = true;
    setSessionExpired(false);
    await supabase!.auth.signOut();
  }, []);

  return { user, isLoading, sessionExpired, signOut };
}
