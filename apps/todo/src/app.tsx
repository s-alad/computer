import * as stylex from '@stylexjs/stylex'
import { fonts } from '@salad/fonts/fonts.stylex'
import { Input } from '@salad/ui/input'
import { Menu } from '@salad/ui/menu'
import { Avatar } from '@salad/auth/avatar'

const styles = stylex.create({
  title: { fontFamily: fonts.display, fontSize: '2rem', fontWeight: 400, margin: 0, textTransform: 'uppercase' },
})

function App() {
  return (
    <div style={{ padding: 24, maxWidth: 360 }}>
      <h1 {...stylex.props(styles.title)}><Menu /></h1>
      <Input placeholder="placeholder" />
      <Avatar />
    </div>
  )
}

export default App
