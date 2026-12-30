import {
  BookOpen,
  Brain,
  Calculator,
  Eye,
  PartyPopper,
  Puzzle,
  Shapes,
  Zap,
  type LucideProps,
} from 'lucide-react';
import type { CategoryId } from '../types/brain';

interface CategoryIconProps extends LucideProps {
  category: CategoryId;
}

export function CategoryIcon({ category, ...props }: CategoryIconProps) {
  switch (category) {
    case 'memory':
      return <Brain {...props} />;
    case 'math':
      return <Calculator {...props} />;
    case 'focus':
      return <Eye {...props} />;
    case 'logic':
      return <Puzzle {...props} />;
    case 'speed':
      return <Zap {...props} />;
    case 'language':
      return <BookOpen {...props} />;
    case 'spatial':
      return <Shapes {...props} />;
    case 'party':
      return <PartyPopper {...props} />;
  }
}
