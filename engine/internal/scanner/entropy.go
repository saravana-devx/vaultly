package scanner

import (
	"math"
	"unicode"
	"unicode/utf8"
)

// entropy is the Shannon entropy of s in bits per character: about 2 to 3 for words, about 4 for
// random hex and 4.5 to 6 for long random letters and digits. Short strings can't score high.
func entropy(s string) float64 {
	counts := map[rune]int{}
	n := 0
	for _, r := range s {
		counts[r]++
		n++
	}
	var h float64
	for _, c := range counts {
		p := float64(c) / float64(n)
		h -= p * math.Log2(p)
	}
	return h
}

// looksRandom tells generated values from words. Every path needs a digit, which nearly all random
// values have and names in code rarely do.
func looksRandom(s string) bool {
	if !hasDigit(s) {
		return false
	}
	n, h := utf8.RuneCountInString(s), entropy(s)
	return n >= 16 && h >= 3.5 ||
		n >= 32 && h >= 3.0 && isHex(s) ||
		n >= 10 && h >= 3.0 && kinds(s) >= 3 // shorter, but mixed like a generated password
}

func hasDigit(s string) bool {
	for _, r := range s {
		if unicode.IsDigit(r) {
			return true
		}
	}
	return false
}

func isHex(s string) bool {
	for _, r := range s {
		if !unicode.Is(unicode.ASCII_Hex_Digit, r) {
			return false
		}
	}
	return true
}

// kinds counts the character classes in s: lower case, upper case, digits and everything else.
func kinds(s string) int {
	var lower, upper, digit, other int
	for _, r := range s {
		switch {
		case unicode.IsLower(r):
			lower = 1
		case unicode.IsUpper(r):
			upper = 1
		case unicode.IsDigit(r):
			digit = 1
		default:
			other = 1
		}
	}
	return lower + upper + digit + other
}
