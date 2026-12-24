vim.cmd[[
	set ignorecase smartcase number relativenumber tabstop=2 shiftwidth=2 signcolumn=yes pumheight=10
	set path+=** cursorline switchbuf=useopen confirm cmdheight=1 laststatus=3
	set undofile noswapfile winborder=single
]]

vim.opt.langmap = "ёйцукенгшщзхъфывапролджэячсмитьбю;`qwertyuiop[]asdfghjkl\\;'zxcvbnm\\,.,ЁЙЦУКЕНГШЩЗХЪФЫВАПРОЛДЖЭЯЧСМИТЬБЮ;~QWERTYUIOP{}ASDFGHJKL:\"ZXCVBNM<>"

-- Filetype mappings
vim.filetype.add({ pattern = { [".*%.yml%..*"] = "yaml", }})

require("vim._core.ui2").enable({})
