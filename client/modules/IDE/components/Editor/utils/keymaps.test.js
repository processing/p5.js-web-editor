import { buildKeymaps } from './keymaps';

describe('editor keymaps', () => {
  it('keeps per-block folding shortcuts without binding Ctrl+Alt brackets', () => {
    const keymaps = buildKeymaps('javascript', jest.fn());
    const bindings = keymaps.flat();
    const keys = bindings.map(({ key }) => key).filter(Boolean);

    expect(keys).toContain('Ctrl-Shift-[');
    expect(keys).toContain('Ctrl-Shift-]');
    expect(keys).not.toContain('Ctrl-Alt-[');
    expect(keys).not.toContain('Ctrl-Alt-]');
  });
});
