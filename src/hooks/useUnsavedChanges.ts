import { useNavigation, usePreventRemove } from '@react-navigation/native';
import { Alert } from 'react-native';

export function useUnsavedChanges(hasChanges: boolean): void {
  const navigation = useNavigation();
  usePreventRemove(hasChanges, ({ data }) => {
    Alert.alert(
      'Descartar alterações?',
      'Você possui alterações que ainda não foram salvas.',
      [
        { text: 'Continuar editando', style: 'cancel' },
        { text: 'Descartar', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
      ],
    );
  });
}
