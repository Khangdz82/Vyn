/**
 * Official Tree-sitter Grammar for the Vyn Programming Language (.vyn, v1.2.6)
 * Enables syntax highlighting on GitHub Linguist, Neovim, Zed, Helix, and Emacs.
 */
module.exports = grammar({
  name: "vyn",

  extras: $ => [
    /\s/,
    $.line_comment,
    $.block_comment,
  ],

  word: $ => $.identifier,

  conflicts: $ => [
    [$.match_arm],
    [$.tuple_pattern, $._expression],
    [$.type_arguments, $.index_expression],
  ],

  rules: {
    source_file: $ => repeat($._item),

    _item: $ => choice(
      $.use_declaration,
      $.function_declaration,
      $.struct_declaration,
      $.enum_declaration,
      $.interface_declaration,
      $.impl_block,
      $.comptime_declaration,
    ),

    line_comment: _ => token(choice(seq("//", /.*/), seq("#", /.*/))),
    block_comment: _ => token(seq("/*", /[^*]*\*+([^/*][^*]*\*+)*/, "/")),

    attribute: $ => seq(
      "@",
      field("name", $.identifier),
      optional(seq("(", optional($.argument_list), ")"))
    ),

    visibility: _ => "pub",

    use_declaration: $ => seq(
      "use",
      $.module_path,
      optional(";")
    ),

    module_path: $ => seq($.identifier, repeat(seq("::", $.identifier))),

    struct_declaration: $ => seq(
      repeat($.attribute),
      optional($.visibility),
      "struct",
      field("name", $.identifier),
      optional($.generic_parameters),
      optional($.where_clause),
      "{",
      repeat($.field_declaration),
      "}"
    ),

    field_declaration: $ => seq(
      repeat($.attribute),
      optional($.visibility),
      field("name", $.identifier),
      ":",
      field("type", $._type),
      optional(choice(",", ";"))
    ),

    enum_declaration: $ => seq(
      repeat($.attribute),
      optional($.visibility),
      "enum",
      field("name", $.identifier),
      "{",
      repeat($.enum_variant),
      "}"
    ),

    enum_variant: $ => seq(
      field("name", $.identifier),
      optional(choice(
        seq("(", optional(seq($.enum_field, repeat(seq(",", $.enum_field)), optional(","))), ")"),
        seq("=", optional("-"), $.integer_literal)
      )),
      optional(choice(",", ";"))
    ),

    enum_field: $ => choice(
      seq(field("name", $.identifier), ":", field("type", $._type)),
      field("type", $._type)
    ),

    interface_declaration: $ => seq(
      repeat($.attribute),
      optional($.visibility),
      "interface",
      field("name", $.identifier),
      "{",
      repeat($.function_declaration),
      "}"
    ),

    impl_block: $ => seq(
      repeat($.attribute),
      "impl",
      field("type", $.identifier),
      optional($.generic_parameters),
      optional($.where_clause),
      "{",
      repeat($.function_declaration),
      "}"
    ),

    function_declaration: $ => seq(
      repeat($.attribute),
      optional($.visibility),
      optional("unsafe"),
      optional("async"),
      optional("comptime"),
      choice("fn", "def"),
      field("name", $.identifier),
      optional($.generic_parameters),
      "(",
      optional($.parameter_list),
      ")",
      optional(seq("->", field("return_type", $._type))),
      optional($.where_clause),
      choice($.block, ";")
    ),

    where_clause: $ => seq(
      "where",
      $.where_predicate,
      repeat(seq(",", $.where_predicate)),
      optional(",")
    ),

    where_predicate: $ => seq(
      $._type,
      ":",
      $._type
    ),

    comptime_declaration: $ => seq(
      repeat($.attribute),
      "comptime",
      choice(
        $.block,
        seq($.identifier, optional(seq(":", $._type)), choice(":=", "="), $._expression)
      )
    ),

    generic_parameters: $ => seq(
      "[",
      $.generic_param,
      repeat(seq(",", $.generic_param)),
      optional(","),
      "]"
    ),

    generic_param: $ => seq(
      optional(choice("comptime", "sym")),
      $.identifier,
      optional(seq(":", $._type)),
      optional(seq("=", $._expression))
    ),

    parameter_list: $ => seq(
      $.parameter,
      repeat(seq(",", $.parameter)),
      optional(",")
    ),

    parameter: $ => seq(
      optional(choice("mut", "let", "move", "isolated", "comptime", "&")),
      field("name", $.identifier),
      optional(seq(":", field("type", $._type))),
      optional(seq("=", field("default", $._expression)))
    ),

    _type: $ => choice(
      $.primitive_type,
      $.table_type,
      $.tainted_type,
      $.generic_type,
      $.reference_type,
      $.result_type,
      $.tuple_type,
      $.identifier,
    ),

    primitive_type: _ => choice(
      "i8", "i16", "i32", "i64", "u8", "u16", "u32", "u64",
      "usize", "isize", "f32", "f64", "bool", "str", "dec",
      "ByteBuf", "IntBuf", "vec3", "vec4", "quat", "mat4"
    ),

    table_type: $ => seq("Table", "[", $._type, "]"),
    tainted_type: $ => seq("tainted", "[", $._type, "]"),
    generic_type: $ => seq(choice($.identifier, "Tensor", "ShardedTensor"), "[", $._type, repeat(seq(",", $._type)), "]"),
    reference_type: $ => prec.right(seq("&", optional("mut"), $._type)),
    result_type: $ => prec.left(seq($._type, "!", $._type)),
    tuple_type: $ => seq("(", optional(seq($._type, repeat(seq(",", $._type)))), ")"),

    block: $ => seq("{", repeat($._statement), "}"),

    _statement: $ => choice(
      $.let_statement,
      $.short_var_decl,
      $.defer_statement,
      $.return_statement,
      $.while_statement,
      $.for_statement,
      $.break_statement,
      $.continue_statement,
      $.pass_statement,
      $.assignment_statement,
      $.expression_statement,
    ),

    tuple_pattern: $ => seq(
      "(",
      choice($.identifier, "_"),
      repeat1(seq(",", choice($.identifier, "_"))),
      optional(","),
      ")"
    ),

    let_statement: $ => seq(
      choice(seq("let", optional("mut")), "mut"),
      field("name", choice($.identifier, $.tuple_pattern)),
      optional(seq(":", $._type)),
      choice(":=", "="),
      $._expression,
      optional(";")
    ),

    short_var_decl: $ => seq(
      field("name", choice($.identifier, $.tuple_pattern)),
      ":=",
      $._expression,
      optional(";")
    ),

    defer_statement: $ => seq(
      "defer",
      choice($.block, $._statement)
    ),

    return_statement: $ => prec.right(seq("return", optional($._expression), optional(";"))),
    break_statement: _ => seq("break", optional(";")),
    continue_statement: _ => seq("continue", optional(";")),
    pass_statement: _ => seq("pass", optional(";")),

    if_expression: $ => seq(
      "if",
      $._expression,
      $.block,
      repeat(seq("elif", $._expression, $.block)),
      optional(seq("else", choice($.if_expression, $.block)))
    ),

    while_statement: $ => seq("while", $._expression, $.block),

    for_statement: $ => seq(
      choice("for", "par_for"),
      $.identifier,
      "in",
      $._expression,
      optional(seq("..", $._expression)),
      $.block
    ),

    unsafe_block: $ => seq("unsafe", $.block),

    assignment_statement: $ => prec.right(1, seq(
      $._expression,
      choice("=", "+=", "-=", "*=", "/=", "%=", "**="),
      $._expression,
      optional(";")
    )),

    expression_statement: $ => seq($._expression, optional(";")),

    match_expression: $ => seq(
      "match",
      field("scrutinee", $._expression),
      "{",
      repeat($.match_arm),
      "}"
    ),

    match_arm: $ => seq(
      $.match_pattern,
      repeat(seq("|", $.match_pattern)),
      choice("=>", ":"),
      choice($.block, $._expression),
      optional(",")
    ),

    match_pattern: $ => choice(
      "_",
      seq($.identifier, "::", $.identifier, optional(seq("(", optional(seq($.identifier, repeat(seq(",", $.identifier)))), ")"))),
      $.integer_literal,
      $.string_literal,
      $.boolean_literal,
      $.identifier,
    ),

    _expression: $ => choice(
      $.if_expression,
      $.match_expression,
      $.unsafe_block,
      $.spawn_expression,
      $.attribute_expression,
      $.or_return_expression,
      $.binary_expression,
      $.unary_expression,
      $.call_expression,
      $.method_call_expression,
      $.field_expression,
      $.enum_literal,
      $.index_expression,
      $.try_expression,
      $.cast_expression,
      $.move_expression,
      $.tuple_expression,
      $.parenthesized_expression,
      $.fstring_literal,
      $.string_literal,
      $.decimal_literal,
      $.float_literal,
      $.integer_literal,
      $.boolean_literal,
      $.identifier,
    ),

    spawn_expression: $ => prec(11, seq("spawn", choice($.block, $._expression))),
    attribute_expression: $ => prec(12, seq(
      "@",
      field("name", $.identifier),
      "(",
      optional($.argument_list),
      ")"
    )),
    or_return_expression: $ => prec.right(2, seq(
      $._expression,
      "or",
      "return",
      optional($._expression)
    )),
    enum_literal: $ => prec(12, seq($.identifier, "::", $.identifier)),
    move_expression: $ => prec(11, seq("move", $.identifier)),
    try_expression: $ => prec.left(11, seq($._expression, "?")),
    cast_expression: $ => prec.left(10, seq($._expression, "as", $._type)),
    field_expression: $ => prec.left(12, seq(field("value", $._expression), ".", field("field", $.identifier))),
    index_expression: $ => prec.left(12, seq($._expression, "[", $._expression, "]")),

    type_arguments: $ => seq(
      "[",
      $._type,
      repeat(seq(",", $._type)),
      optional(","),
      "]"
    ),

    call_expression: $ => prec.left(12, seq(
      field("function", choice($.enum_literal, $.identifier)),
      optional($.type_arguments),
      "(",
      optional($.argument_list),
      ")"
    )),

    method_call_expression: $ => prec.left(12, seq(
      $._expression,
      ".",
      field("method", $.identifier),
      "(",
      optional($.argument_list),
      ")"
    )),

    argument_list: $ => seq($.argument, repeat(seq(",", $.argument)), optional(",")),
    argument: $ => seq(
      optional(choice("mut", "move")),
      optional(seq($.identifier, "=")),
      $._expression
    ),

    unary_expression: $ => prec(9, seq(choice("-", "not", "!", "await"), $._expression)),

    binary_expression: $ => choice(
      prec.left(8, seq($._expression, "**", $._expression)),
      prec.left(7, seq($._expression, choice("*", "/", "%", "*%"), $._expression)),
      prec.left(6, seq($._expression, choice("+", "-", "+%", "-%"), $._expression)),
      prec.left(5, seq($._expression, choice("<<", ">>", "&", "^", "|"), $._expression)),
      prec.left(4, seq($._expression, choice("==", "!=", "<", "<=", ">", ">="), $._expression)),
      prec.left(3, seq($._expression, "and", $._expression)),
      prec.left(2, seq($._expression, "or", $._expression)),
      prec.left(1, seq($._expression, "|>", $._expression)),
    ),

    tuple_expression: $ => seq(
      "(",
      $._expression,
      repeat1(seq(",", $._expression)),
      optional(","),
      ")"
    ),

    parenthesized_expression: $ => seq("(", $._expression, ")"),

    fstring_literal: _ => token(seq('f"', repeat(choice(/[^"\\]/, seq("\\", /./))), '"')),
    string_literal: _ => token(seq('"', repeat(choice(/[^"\\]/, seq("\\", /./))), '"')),
    decimal_literal: _ => token(/[0-9][0-9_]*(\.[0-9_]+)?d/),
    float_literal: _ => token(/[0-9][0-9_]*\.[0-9_]+(f32|f64)?/),
    integer_literal: _ => token(choice(/0[xX][0-9a-fA-F_]+/, /[0-9][0-9_]*(i8|i16|i32|i64|u8|u16|u32|u64)?/)),
    boolean_literal: _ => choice("true", "false", "True", "False"),
    identifier: _ => /[a-zA-Z_][a-zA-Z0-9_]*/,
  }
});
