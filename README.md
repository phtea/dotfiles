dotfiles, which include:
- bash
- tmux (with tmux-sessionazier helper script)
- vim
- nvim
- lazygit
- lazygitrs
- lazydocker
- ghostty
- helix
- i3
- picom
- misc scripts
- ...and gonna be more!

To install dotfiles, use GNU Stow:
```bash
stow bash # or other packages (by name of packages/folders)
```

if using nvim, install dependencies with:
```bash
ubuntu_install_nvim_deps.sh
```
Now added arch bootstrapper, yay!

```bash
arch_bootstrapper.sh
```

### Pi: jump to a message from `/tree`

Install `pi/.pi/agent/extensions/session-tree-jump.ts` under `~/.pi/agent/extensions/` (via `stow pi` or a symlink), then run `/reload` or restart Pi. In fullscreen mode, select an entry in `/tree` and press **Ctrl+G** (`ctrl+g jump`) to close the tree and scroll to that entry without switching branches or stopping generation. **Enter** still does normal tree navigation. Use **Ctrl+End** to return to live output.

Jump works on messages Pi currently renders. For a different branch, compacted-away history, or another entry without a visible row, the tree stays open and shows a notice. The extension uses private fullscreen UI hooks tested on Pi **1.7.0 and 1.8.0**; it is inactive in regular mode or on other Pi versions. In regular mode under tmux, use Copy Mode to search the pane scrollback by text.
