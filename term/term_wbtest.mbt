///|
test "parse_positive_env_int parses valid COLUMNS/LINES and falls back safely" {
  inspect(parse_positive_env_int(None, 80), content="80")
  inspect(parse_positive_env_int(Some(""), 80), content="80")
  inspect(parse_positive_env_int(Some("   "), 24), content="24")
  inspect(parse_positive_env_int(Some("120"), 80), content="120")
  inspect(parse_positive_env_int(Some(" 42 \n"), 24), content="42")
  inspect(parse_positive_env_int(Some("0"), 80), content="80")
  inspect(parse_positive_env_int(Some("-10"), 80), content="80")
  inspect(parse_positive_env_int(Some("80px"), 80), content="80")
  inspect(parse_positive_env_int(Some("999999999"), 80), content="80")
}
