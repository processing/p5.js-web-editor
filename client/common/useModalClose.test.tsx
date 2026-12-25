import React from 'react';
import { render, fireEvent } from '../test-utils';
import { useModalClose } from './useModalClose';
import { useKeyDownHandlers } from './useKeyDownHandlers';

jest.mock('./useKeyDownHandlers');

describe('useModalClose', () => {
  let onClose: jest.Mock;

  beforeEach(() => {
    onClose = jest.fn();
    jest.clearAllMocks();
  });

  function TestModal({ handleClose }: { handleClose: () => void }) {
    const ref = useModalClose(handleClose);
    return (
      <div>
        <div data-testid="outside">Outside</div>
        <div
          data-testid="modal"
          ref={ref as React.RefObject<HTMLDivElement>}
          tabIndex={-1}
          style={{ border: '1px solid black' }}
        >
          Modal content
          <input data-testid="modal-input" type="text" />
        </div>
      </div>
    );
  }

  function mountComponent() {
    return render(<TestModal handleClose={onClose} />);
  }

  it('calls onClose when clicking outside the modal', () => {
    const { getByTestId } = mountComponent();

    fireEvent.click(getByTestId('outside'));

    expect(onClose).toHaveBeenCalled();
  });

  it('does not call onClose when clicking inside the modal', () => {
    const { getByTestId } = mountComponent();

    fireEvent.click(getByTestId('modal'));

    expect(onClose).not.toHaveBeenCalled();
  });

  it('returns a ref that is focused on mount', () => {
    const { getByTestId } = mountComponent();
    const modal = getByTestId('modal');

    expect(document.activeElement).toBe(modal);
  });

  it('calls useKeyDownHandlers with escape handler', () => {
    mountComponent();

    expect(useKeyDownHandlers).toHaveBeenCalledWith({ escape: onClose });
  });

  it('does not re-focus the modal when onClose changes', () => {
    const { getByTestId, rerender } = mountComponent();
    const input = getByTestId('modal-input');
    input.focus();
    expect(document.activeElement).toBe(input);

    rerender(<TestModal handleClose={jest.fn()} />);

    expect(document.activeElement).toBe(input);
  });

  it('restores focus to the previously focused element on unmount', () => {
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    const { getByTestId, unmount } = mountComponent();
    expect(document.activeElement).toBe(getByTestId('modal'));

    unmount();
    expect(document.activeElement).toBe(trigger);

    document.body.removeChild(trigger);
  });
});
