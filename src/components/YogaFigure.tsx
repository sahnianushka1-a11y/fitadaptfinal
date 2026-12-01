import { SharedCharacter } from '@/components/SharedCharacter';
import type { YogaKind } from '@/lib/yogaLibrary';

interface YogaFigureProps {
  kind: YogaKind;
  poseName: string;
}

export function YogaFigure({ kind, poseName }: YogaFigureProps) {
  return (
    <SharedCharacter
      mode="yoga"
      poseKey={kind}
      poseName={poseName}
      playing={false}
    />
  );
}