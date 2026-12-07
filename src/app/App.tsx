import { Toast } from '../components/Toast';
import { BreathingScreen } from '../screens/BreathingScreen';
import { CallScreen } from '../screens/CallScreen';
import { CoachScreen } from '../screens/CoachScreen';
import { ContactsScreen } from '../screens/ContactsScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { PlacePhoneScreen } from '../screens/PlacePhoneScreen';
import { ReportScreen } from '../screens/ReportScreen';
import { SwapScreen } from '../screens/SwapScreen';
import { TrainingResultScreen } from '../screens/TrainingResultScreen';
import { useApp, type Screen } from './AppContext';

/**
 * مسار الطوارئ:  contacts (أول مرة) → home → call → breathing → place → coach ⇄ swap → report
 * مسار التدريب:  home → place → coach ⇄ swap → result
 */
const SCREENS: Record<Screen, () => React.JSX.Element | null> = {
  contacts: ContactsScreen,
  home: HomeScreen,
  call: CallScreen,
  breathing: BreathingScreen,
  place: PlacePhoneScreen,
  coach: CoachScreen,
  swap: SwapScreen,
  report: ReportScreen,
  result: TrainingResultScreen,
};

export function App() {
  const { screen } = useApp();
  const Current = SCREENS[screen];
  return (
    <main className="app">
      <Current key={screen} />
      <Toast />
    </main>
  );
}
