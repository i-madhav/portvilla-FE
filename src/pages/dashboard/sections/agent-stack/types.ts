import type { AgentStackCatalogDto, AgentStackDto } from '@typings/profileApi';
import type { SectionProps } from '../types';

export interface StackCardProps {
  stack: AgentStackDto;
  catalog: AgentStackCatalogDto;
  save: SectionProps['save'];
}

export interface StackEditProps extends StackCardProps {
  done: () => void;
}
