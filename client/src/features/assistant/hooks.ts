import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useLocalStorage, useTimeout } from "usehooks-ts";

const GREETING_DELAY = 5_000;
const INTRO_DELAY = 900; // let the page settle first
const DAY = 86_400_000;

// The greeting bubble: appears by itself a few seconds after the app opens, at most once a day, and
// not on a day the chat was already opened.
export function useGreeting(chatOpen: boolean, hidden: boolean) {
  const [visible, setVisible] = useState(false);
  const [last, setLast] = useLocalStorage("vaultly-assistant-greeted", 0);
  const due = !chatOpen && !hidden && Date.now() - last > DAY;

  useTimeout(
    () => {
      setVisible(true);
      setLast(Date.now());
    },
    due ? GREETING_DELAY : null,
  );
  useEffect(() => {
    if (!chatOpen) return;
    setVisible(false);
    setLast(Date.now());
  }, [chatOpen, setLast]);

  return { visible, dismiss: () => setVisible(false) };
}

// Opens the chat by itself the first time a user reaches the dashboard (once per user and browser).
export function useIntro(userId: string, chatOpen: boolean, open: () => void) {
  const onDashboard = useLocation().pathname.startsWith("/dashboard");
  const [seen, setSeen] = useLocalStorage(
    `vaultly-assistant-intro-${userId}`,
    false,
  );
  useTimeout(open, onDashboard && !seen && !chatOpen ? INTRO_DELAY : null);
  useEffect(() => {
    if (chatOpen && onDashboard) setSeen(true);
  }, [chatOpen, onDashboard, setSeen]);
}
