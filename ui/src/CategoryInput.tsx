import { Button, Input, Tag, TagGroup, makeStyles, tokens, useId } from '@fluentui/react-components';
import { useRef } from 'react';
import { mergeCategories } from './model.ts';

interface Props {
  categories: string[];
  onChange(categories: string[]): void;
  /** What has been typed but not yet taken as a category. The form adds it when it is saved. */
  text: string;
  onTextChange(text: string): void;
  suggestions: string[];
  /** The id for the text field, which the label of the form points to. */
  id?: string;
  labelledBy?: string;
}

const useStyles = makeStyles({
  root: { display: 'grid', rowGap: tokens.spacingVerticalXS },
  tags: { flexWrap: 'wrap', rowGap: tokens.spacingVerticalXS },
  entry: { display: 'flex', columnGap: tokens.spacingHorizontalXS },
  input: { flexGrow: 1, minWidth: 0 },
});

/**
 * The categories of an item as removable tags, with a field that takes a new one at a comma or from the
 * button beside it. Enter is left to the form, which saves at it.
 */
export function CategoryInput({ categories, onChange, text, onTextChange, suggestions, id, labelledBy }: Props) {
  const styles = useStyles();
  const listId = useId('categories');
  const input = useRef<HTMLInputElement>(null);
  const take = (typed: string) => {
    onChange(mergeCategories(categories, typed));
    onTextChange('');
  };

  return (
    <div className={styles.root}>
      {categories.length > 0 && (
        <TagGroup
          className={styles.tags}
          aria-labelledby={labelledBy}
          onDismiss={(_, data) => onChange(categories.filter(name => name !== data.value))}
        >
          {categories.map(name => (
            <Tag key={name} value={name} dismissible dismissIcon={{ 'aria-label': `Poista kategoria ${name}` }}>
              {name}
            </Tag>
          ))}
        </TagGroup>
      )}
      <div className={styles.entry}>
        <Input
          ref={input}
          className={styles.input}
          id={id}
          aria-labelledby={labelledBy}
          list={listId}
          autoComplete="off"
          placeholder="Uusi kategoria"
          title="Pilkku tai painike Lisää lisää kategorian. Enter tallentaa lomakkeen."
          value={text}
          onChange={(event, data) => {
            // Picking a suggestion replaces the text in one step; typing a comma ends a name.
            const picked = (event.nativeEvent as InputEvent).inputType === 'insertReplacementText';
            if (picked || data.value.includes(',')) take(data.value);
            else onTextChange(data.value);
          }}
        />
        <Button
          aria-label="Lisää kategoria"
          onClick={() => {
            take(text);
            // The next category can be typed right away.
            input.current?.focus();
          }}
        >
          Lisää
        </Button>
      </div>
      <datalist id={listId}>
        {suggestions
          .filter(name => !categories.includes(name))
          .map(name => (
            <option key={name} value={name} />
          ))}
      </datalist>
    </div>
  );
}
