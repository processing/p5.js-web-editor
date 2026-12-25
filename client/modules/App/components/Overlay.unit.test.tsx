import React from 'react';
import { reduxRender, screen } from '../../../test-utils';
import { Overlay } from './Overlay';

describe('<Overlay />', () => {
  it('renders as a focusable dialog and moves focus into it on mount', () => {
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();

    const { unmount } = reduxRender(
      <Overlay title="Settings" ariaLabel="Settings" closeOverlay={jest.fn()}>
        <button type="button">Inside</button>
      </Overlay>
    );

    const dialog = screen.getByRole('dialog', { name: 'Settings' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('tabindex', '-1');
    expect(dialog).toHaveFocus();

    unmount();
    expect(trigger).toHaveFocus();

    document.body.removeChild(trigger);
  });
});
