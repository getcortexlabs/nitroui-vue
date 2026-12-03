import { Image } from '../platform'
import { icons } from './icons'
export function Icon({
  name,
  size = 22,
  color = '#1a362b',
}: {
  name: keyof typeof icons
  size?: number
  color?: string
}) {
  return (
    <Image
      image={icons[name]}
      resizeMode="contain"
      style={{ tintColor: color }}
      layout={{ width: size, height: size }}
    />
  )
}
