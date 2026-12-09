import { Content } from '@prismicio/client';
import { SliceComponentProps } from '@prismicio/react';
import { Bounded } from '@components/Bounded';
import { Comparison } from './Comparison';

/**
 * Props for `PricingTable`.
 */
export type PricingTableProps = SliceComponentProps<Content.PricingTableSlice>;

/**
 * Component for "PricingTable" Slices.
 */
const PricingTable = ({ slice }: PricingTableProps) => {
  if ((slice.variation as string) === 'comparison') return <Comparison slice={slice} />;
  return <Bounded as={'section'} yPadding={'sm'}></Bounded>;
};

export default PricingTable;
