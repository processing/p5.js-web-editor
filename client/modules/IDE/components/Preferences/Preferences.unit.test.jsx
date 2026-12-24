import React from 'react';
import { act, fireEvent, reduxRender, screen } from '../../../../test-utils';
import { initialState } from '../../reducers/preferences';
import Preferences from './index';
import * as PreferencesActions from '../../actions/preferences';
import { initialState as filesInitialState } from '../../reducers/files';
import { P5VersionProvider } from '../../hooks/useP5Version';
import { NO_PROTECT_REGEX } from '../../utils/loopProtection';
import { currentP5Version } from '../../../../../common/p5Versions';

describe('<Preferences />', () => {
  // For backwards compatibility, spy on each action creator to see when it was dispatched.
  const props = Object.fromEntries(
    Object.keys(PreferencesActions).map((name) => {
      const spied = jest.spyOn(PreferencesActions, name);
      return [name, spied];
    })
  );

  const subject = (initialPreferences = {}, indexContent) =>
    reduxRender(
      <P5VersionProvider>
        <Preferences />
      </P5VersionProvider>,
      {
        initialState: {
          preferences: {
            ...initialState,
            ...initialPreferences
          },
          files: filesInitialState().map((file) => ({
            ...file,
            ...(indexContent &&
              file.fileType === 'file' &&
              file.name === 'index.html' &&
              file.filePath === '' && { content: indexContent })
          }))
        }
      }
    );

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('font tests', () => {
    it('font size increase button says increase', () => {
      // render the component
      subject({ fontSize: 12 });

      // get ahold of the button for increasing text size
      const fontPlusButton = screen.getByRole('button', {
        name: /increase font size/i
      });

      // check that button says says "Increase"
      expect(fontPlusButton.textContent.toLowerCase()).toBe('increase');
    });

    it('increase font size by 2 when clicking plus button', () => {
      // render the component with font size set to 12
      subject({ fontSize: 12 });

      // get ahold of the button for increasing text size
      const fontPlusButton = screen.getByRole('button', {
        name: /increase font size/i
      });

      // click the button
      act(() => {
        fireEvent.click(fontPlusButton);
      });

      // expect that setFontSize has been called once with the argument 14
      expect(props.setFontSize).toHaveBeenCalledTimes(1);
      expect(props.setFontSize.mock.calls[0][0]).toBe(14);
    });

    it('font size decrease button says decrease', () => {
      // render the component with font size set to 12
      subject({ fontSize: 12 });

      // get ahold of the button for decreasing font size
      const fontPlusButton = screen.getByRole('button', {
        name: /decrease font size/i
      });

      // check that button says "decrease"
      expect(fontPlusButton.textContent.toLowerCase()).toBe('decrease');
    });

    it('decrease font size by 2 when clicking minus button', () => {
      // render the component with font size set to 12
      subject({ fontSize: 12 });

      // get ahold of the button for decreasing text size
      const fontMinusButton = screen.getByRole('button', {
        name: /decrease font size/i
      });

      // click it
      act(() => {
        fireEvent.click(fontMinusButton);
      });

      // expect that setFontSize would have been called once with argument 10
      expect(props.setFontSize).toHaveBeenCalledTimes(1);
      expect(props.setFontSize.mock.calls[0][0]).toBe(10);
    });

    it('font text field changes on manual text input', () => {
      // render the component with font size set to 12
      subject({ fontSize: 12 });

      // get ahold of the text field
      const input = screen.getByRole('textbox', { name: /font size/i });

      // change input to 24
      act(() => {
        fireEvent.change(input, { target: { value: '24' } });
      });

      // submit form
      act(() => {
        fireEvent.submit(
          screen.getByRole('form', {
            name: /set font size/i
          })
        );
      });

      // expect that setFontSize was called once with 24
      expect(props.setFontSize).toHaveBeenCalledTimes(1);
      expect(props.setFontSize.mock.calls[0][0]).toBe(24);
    });

    it('font size CAN NOT go over 36', () => {
      // render the component
      subject({ fontSize: 12 });

      // get ahold of the text field
      const input = screen.getByRole('textbox', { name: /font size/i });

      act(() => {
        fireEvent.change(input, { target: { value: '100' } });
      });

      expect(input.value).toBe('100');

      act(() => {
        fireEvent.submit(
          screen.getByRole('form', {
            name: /set font size/i
          })
        );
      });

      expect(props.setFontSize).toHaveBeenCalledTimes(1);
      expect(props.setFontSize.mock.calls[0][0]).toBe(36);
    });

    it('font size CAN NOT go under 8', () => {
      // render the component
      subject({ fontSize: 12 });

      // get ahold of the text field
      const input = screen.getByRole('textbox', { name: /font size/i });

      act(() => {
        fireEvent.change(input, { target: { value: '0' } });
      });

      expect(input.value).toBe('0');

      act(() => {
        fireEvent.submit(
          screen.getByRole('form', {
            name: /set font size/i
          })
        );
      });

      expect(props.setFontSize).toHaveBeenCalledTimes(1);
      expect(props.setFontSize.mock.calls[0][0]).toBe(8);
    });

    // this case is a bit synthetic because we wouldn't be able to type
    // h and then i, but it tests the same idea
    it('font size input field does NOT take non-integers', () => {
      // render the component
      subject({ fontSize: 12 });

      // get ahold of the text field
      const input = screen.getByRole('textbox', { name: /font size/i });

      act(() => {
        fireEvent.change(input, { target: { value: 'hi' } });
      });

      // it shouldnt have changed at all
      expect(input.value).toBe('12');

      // we hit submit
      act(() => {
        fireEvent.submit(
          screen.getByRole('form', {
            name: /set font size/i
          })
        );
      });

      // it still sets the font size but it's still 12
      expect(props.setFontSize).toHaveBeenCalledTimes(1);
      expect(props.setFontSize.mock.calls[0][0]).toBe(12);
    });

    it('font size input field does NOT take "-"', () => {
      // render the component
      subject({ fontSize: 12 });

      // get ahold of the text field
      const input = screen.getByRole('textbox', { name: /font size/i });

      act(() => {
        fireEvent.change(input, { target: { value: '-' } });
      });

      expect(input.value).toBe('12');

      act(() => {
        fireEvent.submit(
          screen.getByRole('form', {
            name: /set font size/i
          })
        );
      });

      expect(props.setFontSize).toHaveBeenCalledTimes(1);
      expect(props.setFontSize.mock.calls[0][0]).toBe(12);
    });
  });

  const testToggle = (
    checkedRadio,
    uncheckedRadio,
    setter,
    setterExpectedArgument
  ) => {
    // make sure one is false and the other is true
    expect(checkedRadio.checked).toBe(true);
    expect(uncheckedRadio.checked).toBe(false);

    // click on the one already selected
    act(() => {
      fireEvent.click(checkedRadio);
    });

    // the value has not changed so OnChange has not been called
    expect(setter).toHaveBeenCalledTimes(0);
    // this radio buttons should still be the same
    expect(checkedRadio.checked).toBe(true);
    expect(uncheckedRadio.checked).toBe(false);

    // now we click the other one that's not yet selected
    act(() => {
      fireEvent.click(uncheckedRadio);
    });

    // expect that the setter function was called with the value true
    expect(setter).toHaveBeenCalledTimes(1);
    expect(setter.mock.calls[0][0]).toBe(setterExpectedArgument);
  };

  describe('testing theme switching', () => {
    describe('dark mode', () => {
      it('switch to light', () => {
        subject({ theme: 'dark' });

        const themeRadioCurrent = screen.getByRole('radio', {
          name: /dark theme on/i
        });
        expect(themeRadioCurrent.checked).toBe(true);

        const themeRadioAfter = screen.getByRole('radio', {
          name: /light theme on/i
        });
        act(() => {
          fireEvent.click(themeRadioAfter);
        });

        expect(props.setTheme).toHaveBeenCalledTimes(1);
        expect(props.setTheme.mock.calls[0][0]).toBe('light');
      });
    });

    describe('light mode', () => {
      it('switch to dark', () => {
        subject({ theme: 'light' });

        const themeRadioCurrent = screen.getByRole('radio', {
          name: /light theme on/i
        });
        expect(themeRadioCurrent.checked).toBe(true);

        const themeRadioAfter = screen.getByRole('radio', {
          name: /dark theme on/i
        });
        act(() => {
          fireEvent.click(themeRadioAfter);
        });

        expect(props.setTheme).toHaveBeenCalledTimes(1);
        expect(props.setTheme.mock.calls[0][0]).toBe('dark');
      });

      it('switch to contrast', () => {
        subject({ theme: 'light' });

        const themeRadioCurrent = screen.getByRole('radio', {
          name: /light theme on/i
        });
        expect(themeRadioCurrent.checked).toBe(true);

        const themeRadioAfter = screen.getByRole('radio', {
          name: /high contrast theme on/i
        });
        act(() => {
          fireEvent.click(themeRadioAfter);
        });

        expect(props.setTheme).toHaveBeenCalledTimes(1);
        expect(props.setTheme.mock.calls[0][0]).toBe('contrast');
      });
    });
  });

  describe('testing toggle UI elements on starting tab', () => {
    it('autosave toggle, starting at false', () => {
      subject({ autosave: false });

      // get ahold of the radio buttons for toggling autosave
      const autosaveRadioFalse = screen.getByRole('radio', {
        name: /autosave off/i
      });
      const autosaveRadioTrue = screen.getByRole('radio', {
        name: /autosave on/i
      });

      testToggle(
        autosaveRadioFalse,
        autosaveRadioTrue,
        props.setAutosave,
        true
      );
    });

    it('autocloseBracketsQuotes toggle, starting at false', () => {
      // render the component with autocloseBracketsQuotes prop set to false
      subject({ autocloseBracketsQuotes: false });

      // get ahold of the radio buttons for toggling autocloseBracketsQuotes
      const autocloseRadioFalse = screen.getByRole('radio', {
        name: /autoclose brackets and quotes off/i
      });
      const autocloseRadioTrue = screen.getByRole('radio', {
        name: /autoclose brackets and quotes on/i
      });

      testToggle(
        autocloseRadioFalse,
        autocloseRadioTrue,
        props.setAutocloseBracketsQuotes,
        true
      );
    });

    it('autocompleteHinter toggle, starting at false', () => {
      // render the component with autocompleteHinter prop set to false
      subject({ autocompleteHinter: false });

      // get ahold of the radio buttons for toggling autocompleteHinter
      const autocompleteRadioFalse = screen.getByRole('radio', {
        name: /autocomplete hinter off/i
      });
      const autocompleteRadioTrue = screen.getByRole('radio', {
        name: /autocomplete hinter on/i
      });

      testToggle(
        autocompleteRadioFalse,
        autocompleteRadioTrue,
        props.setAutocompleteHinter,
        true
      );
    });

    describe('start autosave value at true', () => {
      it('autosave toggle, starting at true', () => {
        // render the component with autosave prop set to true
        subject({ autosave: true });

        // get ahold of the radio buttons for toggling autosave
        const autosaveRadioFalse = screen.getByRole('radio', {
          name: /autosave off/i
        });
        const autosaveRadioTrue = screen.getByRole('radio', {
          name: /autosave on/i
        });

        testToggle(
          autosaveRadioTrue,
          autosaveRadioFalse,
          props.setAutosave,
          false
        );
      });
    });

    describe('start autoclose brackets value at true', () => {
      it('autocloseBracketsQuotes toggle, starting at true', () => {
        subject({ autocloseBracketsQuotes: true });

        // get ahold of the radio buttons for toggling autocloseBracketsQuotes
        const autocloseRadioFalse = screen.getByRole('radio', {
          name: /autoclose brackets and quotes off/i
        });
        const autocloseRadioTrue = screen.getByRole('radio', {
          name: /autoclose brackets and quotes on/i
        });

        testToggle(
          autocloseRadioTrue,
          autocloseRadioFalse,
          props.setAutocloseBracketsQuotes,
          false
        );
      });
    });

    describe('start autocomplete hinter value at true', () => {
      it('autocompleteHinter toggle, starting at true', () => {
        // render the component with autocompleteHinter prop set to true
        subject({ autocompleteHinter: true });

        // get ahold of the radio buttons for toggling autocompleteHinter
        const autocompleteRadioFalse = screen.getByRole('radio', {
          name: /autocomplete hinter off/i
        });
        const autocompleteRadioTrue = screen.getByRole('radio', {
          name: /autocomplete hinter on/i
        });

        testToggle(
          autocompleteRadioTrue,
          autocompleteRadioFalse,
          props.setAutocompleteHinter,
          false
        );
      });
    });
    // TODO: Consolidate "linewrap" (reference from backend/User model) and "word wrap" (currently used in UI) into consistent naming.
    describe('start linewrap at false', () => {
      it('linewrap toggle, starting at false', () => {
        // render the component with linewrap prop set to false
        subject({ linewrap: false });

        // get ahold of the radio buttons for toggling linewrap
        const linewrapRadioFalse = screen.getByRole('radio', {
          name: /wordwrap off/i
        });
        const linewrapRadioTrue = screen.getByRole('radio', {
          name: /wordwrap on/i
        });

        testToggle(
          linewrapRadioFalse,
          linewrapRadioTrue,
          props.setLinewrap,
          true
        );
      });
    });
    describe('start linewrap at true', () => {
      it('linewrap toggle, starting at true', () => {
        // render the component with linewrap prop set to true
        subject({ linewrap: true });

        // get ahold of the radio buttons for toggling linewrap
        const linewrapRadioFalse = screen.getByRole('radio', {
          name: /wordwrap off/i
        });
        const linewrapRadioTrue = screen.getByRole('radio', {
          name: /wordwrap on/i
        });

        testToggle(
          linewrapRadioTrue,
          linewrapRadioFalse,
          props.setLinewrap,
          false
        );
      });
    });
    describe('loop protection toggle', () => {
      const getIndexFile = (store) =>
        store
          .getState()
          .files.find((f) => f.fileType === 'file' && f.name === 'index.html');

      const getOnRadio = () =>
        screen.getByRole('radio', { name: /loop protection on/i });

      const getOffRadio = () =>
        screen.getByRole('radio', { name: /loop protection off/i });

      it('is ON by default when no noprotect comment exists', () => {
        subject();

        expect(getOnRadio().checked).toBe(true);
        expect(getOffRadio().checked).toBe(false);
      });

      it('is OFF when noprotect comment exists', () => {
        subject(
          {},
          `<!-- noprotect -->
<!DOCTYPE html>
<html>
  <head></head>
  <body></body>
</html>`
        );

        expect(getOnRadio().checked).toBe(false);
        expect(getOffRadio().checked).toBe(true);
      });

      it('adds noprotect comment when turning OFF', () => {
        const { store } = subject();
        const initialIndexFile = getIndexFile(store);
        expect(initialIndexFile.content).not.toMatch(NO_PROTECT_REGEX);

        act(() => {
          fireEvent.click(getOffRadio());
        });

        const updatedIndexFile = getIndexFile(store);
        expect(updatedIndexFile.content).toMatch(NO_PROTECT_REGEX);
        expect(
          updatedIndexFile.content.match(/<!--\s*noprotect\s*-->/g)?.length
        ).toBe(1);
      });

      it('removes noprotect comment when turning ON', () => {
        const { store } = subject(
          {},
          `<!-- noprotect -->
<!DOCTYPE html>
<html>
  <head></head>
  <body></body>
</html>`
        );
        const initialIndexFile = getIndexFile(store);
        expect(initialIndexFile.content).toMatch(NO_PROTECT_REGEX);

        act(() => {
          fireEvent.click(getOnRadio());
        });

        const updatedIndexFile = getIndexFile(store);
        expect(updatedIndexFile.content).not.toMatch(NO_PROTECT_REGEX);
      });

      it('does not change index.html when clicking already selected ON', () => {
        const { store } = subject();
        const initialIndexFile = getIndexFile(store);
        const initialContent = initialIndexFile.content;

        act(() => {
          fireEvent.click(getOnRadio());
        });

        const updatedIndexFile = getIndexFile(store);
        expect(updatedIndexFile.content).toBe(initialContent);
      });

      it('does not change index.html when clicking already selected OFF', () => {
        const { store } = subject(
          {},
          `<!-- noprotect -->
<!DOCTYPE html>
<html>
  <head></head>
  <body></body>
</html>`
        );
        const initialIndexFile = getIndexFile(store);
        const initialContent = initialIndexFile.content;

        act(() => {
          fireEvent.click(getOffRadio());
        });

        const updatedIndexFile = getIndexFile(store);
        expect(updatedIndexFile.content).toBe(initialContent);
      });
    });
  });

  describe('can toggle between general settings and accessibility tabs successfully', () => {
    it('can toggle successfully', () => {
      // render the component with lineNumbers prop set to false
      subject({ lineNumbers: false });

      // switch to accessibility
      act(() => {
        fireEvent.click(
          screen.getByRole('heading', { name: /accessibility/i })
        );
      });

      const accessibilityElement1 = screen.getByRole('radio', {
        name: /line numbers on/i
      });
      expect(accessibilityElement1).toBeInTheDocument();

      // switch back
      act(() => {
        fireEvent.click(
          screen.getByRole('heading', { name: /general settings/i })
        );
      });

      const generalElement1 = screen.getByRole('radio', {
        name: /wordwrap on/i
      });
      expect(generalElement1).toBeInTheDocument();
    });
  });

  describe('testing toggle UI elements on accessibility tab', () => {
    describe('starting linenumbers at false', () => {
      it('lineNumbers toggle, starting at false', () => {
        // render the component with lineNumbers prop set to false
        subject({ lineNumbers: false });

        // switch tabs
        act(() => {
          fireEvent.click(
            screen.getByRole('heading', { name: /accessibility/i })
          );
        });

        // get ahold of the radio buttons for toggling linenumber settings
        const lineNumbersRadioFalse = screen.getByRole('radio', {
          name: /line numbers off/i
        });
        const lineNumbersRadioTrue = screen.getByRole('radio', {
          name: /line numbers on/i
        });

        testToggle(
          lineNumbersRadioFalse,
          lineNumbersRadioTrue,
          props.setLineNumbers,
          true
        );
      });
    });

    describe('starting linenumbers at true', () => {
      it('lineNumbers toggle, starting at true', () => {
        // render the component with lineNumbers prop set to false
        subject({ lineNumbers: true });

        // switch tabs
        act(() => {
          fireEvent.click(
            screen.getByRole('heading', { name: /accessibility/i })
          );
        });

        // get ahold of the radio buttons for toggling linenumber settings
        const lineNumbersRadioFalse = screen.getByRole('radio', {
          name: /line numbers off/i
        });
        const lineNumbersRadioTrue = screen.getByRole('radio', {
          name: /line numbers on/i
        });

        testToggle(
          lineNumbersRadioTrue,
          lineNumbersRadioFalse,
          props.setLineNumbers,
          false
        );
      });
    });

    describe('starting lintWarning at false', () => {
      it('lintWarning toggle, starting at false', () => {
        // render the component with lintWarning prop set to false
        subject({ lintWarning: false });

        // switch tabs
        act(() => {
          fireEvent.click(
            screen.getByRole('heading', { name: /accessibility/i })
          );
        });

        // get ahold of the radio buttons for toggling line warning
        const lintWarningRadioFalse = screen.getByRole('radio', {
          name: /lint warning off/i
        });
        const lintWarningRadioTrue = screen.getByRole('radio', {
          name: /lint warning on/i
        });

        testToggle(
          lintWarningRadioFalse,
          lintWarningRadioTrue,
          props.setLintWarning,
          true
        );
      });
    });

    describe('starting lintWarning at true', () => {
      it('lintWarning toggle, starting at true', () => {
        // render the component with lintWarning prop set to false
        subject({ lintWarning: true });

        // switch tabs
        act(() => {
          fireEvent.click(
            screen.getByRole('heading', { name: /accessibility/i })
          );
        });

        // get ahold of the radio buttons for toggling line warning
        const lintWarningRadioFalse = screen.getByRole('radio', {
          name: /lint warning off/i
        });
        const lintWarningRadioTrue = screen.getByRole('radio', {
          name: /lint warning on/i
        });

        testToggle(
          lintWarningRadioTrue,
          lintWarningRadioFalse,
          props.setLintWarning,
          false
        );
      });
    });

    const testCheckbox = (arialabel, startState, setter) => {
      subject({
        textOutput: startState && arialabel === 'text output on',
        soundOutput: startState && arialabel === 'sound output on',
        gridOutput: startState && arialabel === 'table output on'
      });

      // switch tabs
      act(() => {
        fireEvent.click(
          screen.getByRole('heading', { name: /accessibility/i })
        );
      });

      const testedCheckbox = screen.getByRole('checkbox', { name: arialabel });

      if (startState) {
        expect(testedCheckbox.checked).toBe(true);
      } else {
        expect(testedCheckbox.checked).toBe(false);
      }

      act(() => {
        fireEvent.click(testedCheckbox);
      });

      expect(props[setter]).toHaveBeenCalledTimes(1);
      expect(props[setter].mock.calls[0][0]).toBe(!startState);
    };

    it('clicking on text output checkbox to unselect it', () => {
      testCheckbox('text output on', true, 'setTextOutput');
    });

    it('clicking on text output checkbox to select it', () => {
      testCheckbox('text output on', false, 'setTextOutput');
    });

    it('clicking on grid output checkbox to unselect it', () => {
      testCheckbox('table output on', true, 'setGridOutput');
    });

    it('clicking on grid output checkbox to select it', () => {
      testCheckbox('table output on', false, 'setGridOutput');
    });

    describe('multiple checkboxes can be selected', () => {
      it('multiple checkboxes can be selected', () => {
        subject({
          textOutput: true,
          gridOutput: true
        });

        // switch tabs
        act(() => {
          fireEvent.click(
            screen.getByRole('heading', { name: /accessibility/i })
          );
        });

        const textOutputCheckbox = screen.getByRole('checkbox', {
          name: 'text output on'
        });
        const gridOutputCheckbox = screen.getByRole('checkbox', {
          name: 'table output on'
        });

        expect(textOutputCheckbox.checked).toBe(true);
        expect(gridOutputCheckbox.checked).toBe(true);
      });
    });

    describe('none of the checkboxes can be selected', () => {
      it('none of the checkboxes can be selected', () => {
        subject({
          textOutput: false,
          gridOutput: false
        });

        // switch tabs
        act(() => {
          fireEvent.click(
            screen.getByRole('heading', { name: /accessibility/i })
          );
        });

        const textOutputCheckbox = screen.getByRole('checkbox', {
          name: 'text output on'
        });
        const gridOutputCheckbox = screen.getByRole('checkbox', {
          name: 'table output on'
        });

        expect(textOutputCheckbox.checked).toBe(false);
        expect(gridOutputCheckbox.checked).toBe(false);
      });
    });
  });

  describe('webgpu add-on toggle', () => {
    const p5URL = (version) =>
      `https://cdn.jsdelivr.net/npm/p5@${version}/lib/p5.js`;
    const webgpuURL = (version) =>
      `https://cdn.jsdelivr.net/npm/p5@${version}/lib/p5.webgpu.js`;

    const indexWith = (...urls) => `<!DOCTYPE html>
<html>
  <head>
    ${urls.map((url) => `<script src="${url}"></script>`).join('\n')}
  </head>
  <body>
    <script src="sketch.js"></script>
  </body>
</html>`;

    const renderLibraryTab = (indexContent) =>
      subject({ tabIndex: 2 }, indexContent);

    const getScripts = (store) => {
      const indexFile = store
        .getState()
        .files.find((f) => f.fileType === 'file' && f.name === 'index.html');
      const dom = new DOMParser().parseFromString(
        indexFile.content,
        'text/html'
      );
      return [...dom.querySelectorAll('script')].map((s) =>
        s.getAttribute('src')
      );
    };

    const changeVersion = (version) => {
      act(() => {
        fireEvent.click(
          screen.getByRole('button', { name: /select p5\.js version/i })
        );
      });
      act(() => {
        fireEvent.click(screen.getByRole('button', { name: version }));
      });
    };

    it('is hidden for versions without the add-on', () => {
      renderLibraryTab(indexWith(p5URL('2.1.2')));

      expect(
        screen.queryByRole('radio', { name: /webgpu.* on$/i })
      ).not.toBeInTheDocument();
    });

    it('adds the add-on right after p5.js when turned on', () => {
      const { store } = renderLibraryTab(indexWith(p5URL('2.2.0')));

      act(() => {
        fireEvent.click(screen.getByRole('radio', { name: /webgpu.* on$/i }));
      });

      expect(getScripts(store)).toEqual([
        p5URL('2.2.0'),
        webgpuURL('2.2.0'),
        'sketch.js'
      ]);
    });

    it('removes the add-on when turned off', () => {
      const { store } = renderLibraryTab(
        indexWith(p5URL('2.2.0'), webgpuURL('2.2.0'))
      );

      act(() => {
        fireEvent.click(screen.getByRole('radio', { name: /webgpu.* off$/i }));
      });

      expect(getScripts(store)).toEqual([p5URL('2.2.0'), 'sketch.js']);
    });

    it('keeps the add-on version in sync with p5.js', () => {
      const { store } = renderLibraryTab(
        indexWith(p5URL(currentP5Version), webgpuURL(currentP5Version))
      );

      changeVersion('2.2.0');

      expect(getScripts(store)).toEqual([
        p5URL('2.2.0'),
        webgpuURL('2.2.0'),
        'sketch.js'
      ]);
    });

    it('removes the add-on when switching to a version without it', () => {
      const { store } = renderLibraryTab(
        indexWith(p5URL(currentP5Version), webgpuURL(currentP5Version))
      );

      changeVersion('2.1.2');

      expect(getScripts(store)).toEqual([p5URL('2.1.2'), 'sketch.js']);
    });
  });
});
