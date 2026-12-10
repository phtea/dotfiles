vim.cmd[[
  set ignorecase smartcase number relativenumber tabstop=2 shiftwidth=2 signcolumn=yes guicursor= pumheight=10
  set path+=** cursorline cursorlineopt=number showtabline=0 switchbuf=useopen confirm
  set undofile noswapfile winborder=single tm=10000 scrolloff=99 scrolloffpad=1
]]

vim.opt.langmap = "ёйцукенгшщзхъфывапролджэячсмитьбю;`qwertyuiop[]asdfghjkl\\;'zxcvbnm\\,.,ЁЙЦУКЕНГШЩЗХЪФЫВАПРОЛДЖЭЯЧСМИТЬБЮ;~QWERTYUIOP{}ASDFGHJKL:\"ZXCVBNM<>"

-- Remove the mouse help entry and its separator from the context menu.
pcall(vim.cmd, [[aunmenu PopUp.How-to\ disable\ mouse]])
pcall(vim.cmd, "aunmenu PopUp.-2-")

vim.opt.statusline:prepend("%{get(b:, 'gitsigns_head', '') == '' ? '' : b:gitsigns_head . ' '}") -- git branch

-- Filetype mappings
vim.filetype.add({
		extension = { yml = "yaml" },
		filename = { [".env"] = "dosini" },
		pattern = {
			[".*%.env%..*"] = "dosini",
			[".*%.yml%..*"] = "yaml",
		},
})
