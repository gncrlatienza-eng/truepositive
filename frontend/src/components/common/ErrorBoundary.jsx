import { Component } from "react";
import { Button } from "@/components/base/buttons/button";

// Contains a render crash to the routed page content instead of unmounting
// the whole app (sidebar and top bar included).
export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("ErrorBoundary caught:", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="bui-scope flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center">
          <h2 className="m-0 text-headline-medium text-text-primary">Something went wrong</h2>
          <p className="m-0 max-w-md text-body-regular text-text-secondary">
            This page hit an unexpected error. Reloading usually fixes it.
          </p>
          <Button onClick={() => window.location.reload()}>Reload</Button>
        </div>
      );
    }
    return this.props.children;
  }
}
