import { cardLabel } from '../cards';
import type { Card } from '../cards';
import type { CardId } from '../model/grid';
import { plural } from '../model/text';
import { RoomWalls } from '../ui/RoomWalls';

interface RoomGroupSectionProps {
  cards: Card[];
  current: CardId | null;
  onPick: (id: CardId) => void;
}

export function RoomGroupSection({ cards, current, onPick }: RoomGroupSectionProps) {
  return (
    <section className="group">
      <h3>
        {cards[0].name}
        <span>{plural(cards.length, 'orientation')}</span>
      </h3>
      <div className="group-cards">
        {cards.map((card) => {
          const isCurrent = card.id === current;
          return (
            <button
              key={card.id}
              className={`result${isCurrent ? ' selected' : ''}`}
              onClick={() => onPick(card.id)}
              title={cardLabel(card)}
            >
              <span className="result-art">
                <img src={card.url} alt={cardLabel(card)} loading="lazy" />
                <RoomWalls doors={card.doors} />
              </span>
              {isCurrent && <span className="current-tag">Current</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
