import { useCallback, useState } from "react";

export type Command = {
  execute: () => void | Promise<void>;
  undo?: () => void | Promise<void>;
  redo?: () => void | Promise<void>;
};

export const useCommandHistory = () => {
  const [history, setHistory] = useState<Command[]>([]);
  const [future, setFuture] = useState<Command[]>([]);

  const execute = useCallback((command: Command) => {
    void command.execute();
    setHistory((current) => [...current, command]);
    setFuture([]);
  }, []);

  const undo = useCallback(() => {
    setHistory((current) => {
      const next = [...current];
      const command = next.pop();

      if (!command?.undo) {
        return current;
      }

      void command.undo();
      setFuture((currentFuture) => [command, ...currentFuture]);

      return next;
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((current) => {
      const next = [...current];
      const command = next.shift();

      if (!command) {
        return current;
      }

      if (command.redo) {
        void command.redo();
      } else {
        void command.execute();
      }

      setHistory((currentHistory) => [...currentHistory, command]);

      return next;
    });
  }, []);

  return {
    execute,
    undo,
    redo,
    canUndo: history.length > 0,
    canRedo: future.length > 0,
  };
};
