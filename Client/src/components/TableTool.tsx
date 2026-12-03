import type { ComponentPropsWithoutRef } from 'react';
import styles from './TableTool.module.css';

type Props =
  | ({ as?: 'button' } & ComponentPropsWithoutRef<'button'>)
  | ({ as: 'summary' } & ComponentPropsWithoutRef<'summary'>)
  | ({ as: 'label' } & ComponentPropsWithoutRef<'label'>);

export default function TableTool(props: Props) {
  const classes = [styles.control, props.className].filter(Boolean).join(' ');
  if (props.as === 'summary') {
    const { as: Tag, ...rest } = props;
    return <Tag {...rest} className={classes} />;
  }
  if (props.as === 'label') {
    const { as: Tag, ...rest } = props;
    return <Tag {...rest} className={classes} />;
  }
  const { as: Tag = 'button', ...rest } = props;
  return <Tag type="button" {...rest} className={classes} />;
}
