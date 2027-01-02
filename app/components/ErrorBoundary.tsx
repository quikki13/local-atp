"use client";

import { Component, ReactNode } from "react";
import { Callout } from "@radix-ui/themes";

interface IProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface IState {
  error: Error | null;
}

// Ловит ошибки РЕНДЕРА в дереве children и рисует fallback вместо падения всего дерева.
export class ErrorBoundary extends Component<IProps, IState> {
  state: IState = { error: null };

  static getDerivedStateFromError(error: Error): IState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        this.props.fallback ?? (
          <Callout.Root color="ruby" role="alert">
            <Callout.Text>
              Что-то пошло не так при отображении: {this.state.error.message}
            </Callout.Text>
          </Callout.Root>
        )
      );
    }

    return this.props.children;
  }
}
