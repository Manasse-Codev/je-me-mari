import roseWreath from '../../assets/card-styles/rose-wreath.jpeg';
import poppyHeart from '../../assets/card-styles/poppy-heart.jpeg';
import floralOutline from '../../assets/card-styles/floral-outline.jpeg';
import goldHearts from '../../assets/card-styles/gold-hearts.jpeg';
import goldConfettiHeart from '../../assets/card-styles/gold-confetti-heart.jpeg';
import redRibbonHeart from '../../assets/card-styles/red-ribbon-heart.jpeg';
import redHeartCollage from '../../assets/card-styles/red-heart-collage.jpeg';
import embroideredRoses from '../../assets/card-styles/embroidered-roses.jpeg';
import goldRimRedHeart from '../../assets/card-styles/gold-rim-red-heart.jpeg';
import fineLineHeart from '../../assets/card-styles/fine-line-heart.jpeg';
import simpleRedHeart from '../../assets/card-styles/simple-red-heart.jpeg';

export const cardStyles = [
  { id: 'rose-wreath', name: 'Roses rouges', image: roseWreath, accent: '#8e2538', ornamental: '#bd5360', surface: '#fff9f7', aspectRatio: '736 / 899', photoTop: '21%', photoLeft: '41%', photoSize: '18%', textTop: '41%', textLeft: '19%', textWidth: '62%', align: 'center' },
  { id: 'poppy-heart', name: 'Fleurs rouges', image: poppyHeart, accent: '#9f2836', ornamental: '#ce5960', surface: '#fffafa', aspectRatio: '1', photoTop: '27%', photoLeft: '41%', photoSize: '18%', textTop: '47%', textLeft: '19%', textWidth: '62%', align: 'center' },
  { id: 'floral-outline', name: 'Couronne fleurie', image: floralOutline, accent: '#8b273b', ornamental: '#be4b58', surface: '#fffaf7', aspectRatio: '1', photoTop: '21%', photoLeft: '42%', photoSize: '16%', textTop: '40%', textLeft: '19%', textWidth: '62%', align: 'center' },
  { id: 'gold-hearts', name: 'Cœurs dorés', image: goldHearts, accent: '#754b20', ornamental: '#c09a51', surface: '#fffdf8', aspectRatio: '1', photoTop: '20%', photoLeft: '42%', photoSize: '16%', textTop: '39%', textLeft: '19%', textWidth: '62%', align: 'center' },
  { id: 'gold-confetti-heart', name: 'Éclat champagne', image: goldConfettiHeart, accent: '#775b2e', ornamental: '#c3a96d', surface: '#fffdf7', aspectRatio: '500 / 730', photoTop: '26%', photoLeft: '42%', photoSize: '15%', textTop: '44%', textLeft: '20%', textWidth: '60%', align: 'center' },
  { id: 'red-ribbon-heart', name: 'Ruban de velours', image: redRibbonHeart, accent: '#7d1627', ornamental: '#be4650', surface: '#fff9fa', aspectRatio: '361 / 612', photoTop: '38%', photoLeft: '42%', photoSize: '15%', textTop: '55%', textLeft: '18%', textWidth: '64%', align: 'center' },
  { id: 'red-heart-collage', name: 'Pluie de cœurs', image: redHeartCollage, accent: '#8d2431', ornamental: '#c4474e', surface: '#fffafa', aspectRatio: '1', photoTop: '25%', photoLeft: '42%', photoSize: '16%', textTop: '44%', textLeft: '19%', textWidth: '62%', align: 'center' },
  { id: 'embroidered-roses', name: 'Roses brodées', image: embroideredRoses, accent: '#702632', ornamental: '#b98547', surface: '#fbf5e9', aspectRatio: '1', photoTop: '28%', photoLeft: '42%', photoSize: '16%', textTop: '47%', textLeft: '19%', textWidth: '62%', align: 'center' },
  { id: 'gold-rim-red-heart', name: 'Dorure rouge', image: goldRimRedHeart, accent: '#f7e7c3', ornamental: '#d3a44c', surface: '#6e1020', aspectRatio: '736 / 770', photoTop: '8%', photoLeft: '42%', photoSize: '16%', textTop: '31%', textLeft: '16%', textWidth: '68%', align: 'center' },
  { id: 'fine-line-heart', name: 'Ligne délicate', image: fineLineHeart, accent: '#72552e', ornamental: '#ba9251', surface: '#fffdf8', aspectRatio: '1', photoTop: '36%', photoLeft: '70%', photoSize: '20%', textTop: '26%', textLeft: '10%', textWidth: '53%', align: 'center' },
  { id: 'simple-red-heart', name: 'Cœur rouge', image: simpleRedHeart, accent: '#a81927', ornamental: '#d4585d', surface: '#fffefe', aspectRatio: '736 / 1226', photoTop: '6%', photoLeft: '42%', photoSize: '16%', textTop: '25%', textLeft: '10%', textWidth: '80%', align: 'center' }
] as const;

export type CardStyleId = (typeof cardStyles)[number]['id'];
export const defaultCardStyle: CardStyleId = 'rose-wreath';

export function getCardStyle(id: string | undefined) {
  return cardStyles.find((style) => style.id === id) ?? cardStyles[0];
}
