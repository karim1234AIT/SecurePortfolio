
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SecurePortfolio {

    // Structure du portfolio
    struct Portfolio {
        string ipfsCID;
        bytes32 portfolioHash;
        uint256 createdAt;
        uint256 updatedAt;
        uint256 version;
        bool exists;
    }

    // Stockage des portfolios
    mapping(address => Portfolio) private portfolios;

    // Historique des versions
    mapping(address => Portfolio[]) private portfolioHistory;

    // Autorisations des recruteurs
    mapping(address => mapping(address => bool))
        private authorizations;

    // Evenements
    event PortfolioCreated(
        address indexed candidate,
        string ipfsCID,
        bytes32 portfolioHash
    );

    event PortfolioUpdated(
        address indexed candidate,
        uint256 version
    );

    event RecruiterAuthorized(
        address indexed candidate,
        address indexed recruiter
    );

    event RecruiterRevoked(
        address indexed candidate,
        address indexed recruiter
    );

    event PortfolioVerified(
        address indexed candidate,
        address indexed verifier,
        bool valid
    );

    event AccessRequested(
        address indexed candidate,
        address indexed recruiter
    );

    // Verification de l'existence du portfolio
    modifier hasPortfolio(address candidate) {
        require(
            portfolios[candidate].exists,
            "Portfolio not found"
        );
        _;
    }

    // Verification des droits d'acces
    modifier canAccess(address candidate) {
        require(
            msg.sender == candidate ||
            authorizations[candidate][msg.sender],
            "Recruiter not authorized"
        );
        _;
    }

    // Creation du portfolio
    function createPortfolio(
        string calldata _ipfsCID,
        bytes32 _portfolioHash
    ) external {
        require(
            !portfolios[msg.sender].exists,
            "Portfolio already exists"
        );

        require(bytes(_ipfsCID).length > 0, "Invalid CID");
        require(_portfolioHash != bytes32(0), "Invalid hash");

        portfolios[msg.sender] = Portfolio(
            _ipfsCID,
            _portfolioHash,
            block.timestamp,
            block.timestamp,
            1,
            true
        );

        portfolioHistory[msg.sender].push(
            portfolios[msg.sender]
        );

        emit PortfolioCreated(
            msg.sender,
            _ipfsCID,
            _portfolioHash
        );
    }

    // Mise a jour du portfolio
    function updatePortfolio(
        string calldata _ipfsCID,
        bytes32 _portfolioHash
    ) external hasPortfolio(msg.sender) {

        require(bytes(_ipfsCID).length > 0, "Invalid CID");
        require(_portfolioHash != bytes32(0), "Invalid hash");

        Portfolio storage p = portfolios[msg.sender];

        p.ipfsCID = _ipfsCID;
        p.portfolioHash = _portfolioHash;
        p.updatedAt = block.timestamp;
        p.version++;

        portfolioHistory[msg.sender].push(p);

        emit PortfolioUpdated(msg.sender, p.version);
    }

    // Demande d'acces par un recruteur
    function requestAccess(address _candidate)
        external
        hasPortfolio(_candidate)
    {
        emit AccessRequested(_candidate, msg.sender);
    }

    // Autorisation d'un recruteur
    function authorizeRecruiter(address _recruiter)
        external
        hasPortfolio(msg.sender)
    {
        require(
            _recruiter != address(0) &&
            _recruiter != msg.sender,
            "Invalid recruiter"
        );

        authorizations[msg.sender][_recruiter] = true;

        emit RecruiterAuthorized(msg.sender, _recruiter);
    }

    // Revocation d'un recruteur
    function revokeRecruiter(address _recruiter)
        external
        hasPortfolio(msg.sender)
    {
        authorizations[msg.sender][_recruiter] = false;

        emit RecruiterRevoked(msg.sender, _recruiter);
    }

    // Verification d'une autorisation
    function isRecruiterAuthorized(
        address _candidate,
        address _recruiter
    ) external view returns (bool) {
        return authorizations[_candidate][_recruiter];
    }

    // Consultation du portfolio
    function getPortfolio(address _candidate)
        external
        view
        hasPortfolio(_candidate)
        canAccess(_candidate)
        returns (Portfolio memory)
    {
        return portfolios[_candidate];
    }

    // Consultation de l'historique
    function getPortfolioHistory(address _candidate)
        external
        view
        hasPortfolio(_candidate)
        canAccess(_candidate)
        returns (Portfolio[] memory)
    {
        return portfolioHistory[_candidate];
    }

    // Verification d'integrite sans transaction
    function isPortfolioHashValid(
        address _candidate,
        bytes32 _hash
    )
        external
        view
        hasPortfolio(_candidate)
        returns (bool)
    {
        return portfolios[_candidate].portfolioHash == _hash;
    }

    // Verification avec journalisation blockchain
    function verifyPortfolio(
        address _candidate,
        bytes32 _hash
    )
        external
        hasPortfolio(_candidate)
        canAccess(_candidate)
        returns (bool)
    {
        bool valid =
            portfolios[_candidate].portfolioHash == _hash;

        emit PortfolioVerified(
            _candidate,
            msg.sender,
            valid
        );

        return valid;
    }
}
