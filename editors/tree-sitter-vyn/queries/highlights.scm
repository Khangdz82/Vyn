; Vyn v1.2.7 Tree-sitter Highlight Queries (GitHub Linguist / Neovim / Zed / Helix)

(line_comment) @comment
(block_comment) @comment

(string_literal) @string
(fstring_literal) @string.special
(integer_literal) @number
(float_literal) @number.float
(decimal_literal) @number.float
(boolean_literal) @boolean

(primitive_type) @type.builtin
(struct_declaration name: (identifier) @type)
(enum_declaration name: (identifier) @type)
(interface_declaration name: (identifier) @type)
(enum_variant name: (identifier) @constructor)
(enum_literal (identifier) @type "::" (identifier) @constructor)

(function_declaration name: (identifier) @function)
(call_expression function: (identifier) @function.call)
(method_call_expression method: (identifier) @function.method.call)
(field_declaration name: (identifier) @property)
(field_expression field: (identifier) @property)
(parameter name: (identifier) @variable.parameter)

(attribute "@" @punctuation.special name: (identifier) @attribute)
(attribute_expression "@" @punctuation.special name: (identifier) @attribute)

[
  "fn" "def" "pub" "struct" "enum" "interface" "impl" "use"
  "let" "mut" "move" "isolated" "spawn" "comptime" "unsafe"
  "if" "elif" "else" "match" "while" "for" "par_for" "in"
  "return" "break" "continue" "pass" "defer"
  "async" "await" "as" "where" "and" "or" "not"
  "Table" "tainted" "Tensor" "ShardedTensor"
] @keyword

[
  ":=" "=" "+=" "-=" "*=" "/=" "%=" "**="
  "+%" "-%" "*%" "|>" "->" "=>" "::" ".."
  "==" "!=" "<" "<=" ">" ">=" "<<" ">>"
  "+" "-" "*" "/" "%" "&" "|" "^" "!" "?"
] @operator

["(" ")" "[" "]" "{" "}"] @punctuation.bracket
["," "." ":" ";"] @punctuation.delimiter
