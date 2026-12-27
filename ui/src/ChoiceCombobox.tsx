import { Combobox, type ComboboxProps, Option, makeStyles } from '@fluentui/react-components';
import { type KeyboardEvent, useRef, useState } from 'react';
import { matchingChoices, sameText } from './model.ts';

const useStyles = makeStyles({
  standard: { fontStyle: 'italic' },
});

interface Props extends Omit<ComboboxProps, 'value' | 'onChange' | 'children' | 'open' | 'selectedOptions'> {
  /** The names to choose from. */
  choices: string[];
  /** The choices that are always in the menu. They are told apart from the others by italics. */
  standard?: readonly string[];
  value: string;
  onValueChange(value: string): void;
  /** The text of the option that adds the typed name, such as: Add a new group "x". */
  addLabel(typed: string): string;
  /** What the button that opens the menu is called for a screen reader. */
  menuLabel: string;
  /** Called for Enter when it does not choose from the menu: what Enter does then is up to the form. */
  onEnter(event: KeyboardEvent<HTMLInputElement>): void;
}

const keysThatMoveInMenu = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End']);

/**
 * A name, such as the group or the kind of an item, is chosen from the menu of the names there are. A name
 * that is not in the menu is added by typing it: it is in the menu from then on, for as long as an item
 * has it.
 */
export function ChoiceCombobox({
  choices,
  standard = [],
  value,
  onValueChange,
  onEnter,
  addLabel,
  menuLabel,
  ...control
}: Props) {
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  // What has been typed since the menu opened. The menu shows the choices that contain it, and all of
  // them when it is opened without typing, so that the name can be changed to any other.
  const [typedNow, setTypedNow] = useState('');
  const movedInMenu = useRef(false);

  const typed = value.trim();
  const existing = choices.find(choice => sameText(choice, typed));
  const shown = typedNow.trim() ? matchingChoices(choices, typedNow) : choices;
  const addsNew = typed !== '' && !existing;
  // A menu with nothing in it is not shown: it would be an empty box under the field.
  const menuShown = open && (shown.length > 0 || addsNew);

  function menuIsLeft() {
    setTypedNow('');
    movedInMenu.current = false;
  }

  function enterForTheForm(event: KeyboardEvent<HTMLInputElement>) {
    if (keysThatMoveInMenu.has(event.key)) movedInMenu.current = true;
    if (event.key !== 'Enter') return;
    // An option that was moved to with the arrow keys is chosen with Enter, as in any menu.
    if (menuShown && movedInMenu.current && !event.ctrlKey) return;
    // Otherwise Enter is the form's, as in the other fields. Fluent would open or close the menu with it.
    event.stopPropagation();
    setOpen(false);
    menuIsLeft();
    onEnter(event);
  }

  return (
    <Combobox
      freeform
      // No option is active until one is moved to or typed, so Tab out of an opened menu chooses nothing.
      disableAutoFocus
      autoComplete="off"
      // The arrow keys open the menu from the field, so Tab goes straight on to the next field.
      expandIcon={{ tabIndex: -1, 'aria-label': menuLabel }}
      {...control}
      value={value}
      selectedOptions={existing ? [existing] : []}
      open={menuShown}
      onOpenChange={(_, data) => {
        setOpen(data.open);
        if (!data.open) menuIsLeft();
      }}
      // Fluent does not tell that a menu closes when it was not shown, so leaving the field closes it here.
      onBlur={() => setOpen(false)}
      onChange={event => {
        onValueChange(event.target.value);
        setTypedNow(event.target.value);
        movedInMenu.current = false;
      }}
      onOptionSelect={(_, data) => {
        // Fluent also reports that typing cleared the selection. The typed text stays as it is then.
        if (data.optionText === undefined) return;
        onValueChange(data.optionText);
        menuIsLeft();
      }}
      onKeyDownCapture={enterForTheForm}
    >
      {addsNew && (
        <Option key={`new ${typed}`} value={typed} text={typed}>
          {addLabel(typed)}
        </Option>
      )}
      {shown.map(choice => (
        <Option key={`choice ${choice}`} className={standard.includes(choice) ? styles.standard : undefined}>
          {choice}
        </Option>
      ))}
    </Combobox>
  );
}
