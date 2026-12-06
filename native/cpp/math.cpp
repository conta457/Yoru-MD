#include <iostream>
#include <numeric>
#include <cstdint>
#include <cstdlib>
int main() {
    std::int64_t a, b;
    if (!(std::cin >> a >> b) || a < -1000000 || a > 1000000 || b < -1000000 || b > 1000000) return 2;
    std::string extra;
    if (std::cin >> extra) return 2;
    std::cout << std::gcd(a,b) << " " << std::lcm(a,b) << '\n';
}
